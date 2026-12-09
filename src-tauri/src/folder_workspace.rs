use notify::{Event, EventKind, RecommendedWatcher, RecursiveMode, Watcher};
use std::collections::{HashMap, HashSet};
use std::hash::{Hash, Hasher};
use std::path::{Component, Path, PathBuf};
use std::sync::mpsc::{self, RecvTimeoutError, Sender};
use std::sync::{Arc, Mutex};
use std::time::Duration;
use tauri::Emitter;

const MAX_TEXT_FILE_SIZE: u64 = 16 * 1024 * 1024;
const MAX_ASSET_FILE_SIZE: u64 = 32 * 1024 * 1024;
const MAX_TOTAL_FOLDER_BYTES: u64 = 256 * 1024 * 1024;
const WATCH_DEBOUNCE: Duration = Duration::from_millis(250);

#[derive(Clone, Debug, serde::Serialize)]
pub(crate) struct FolderAssetPayload {
    pub path: String,
    pub bytes: Vec<u8>,
}

#[derive(Clone, Debug, serde::Serialize)]
pub(crate) struct FolderDocumentPayload {
    pub name: String,
    pub path: String,
    pub files: HashMap<String, String>,
    pub assets: Vec<FolderAssetPayload>,
}

#[derive(Clone, Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct FolderFileWrite {
    pub path: String,
    pub content: String,
}

#[derive(Clone, Debug, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct FolderAssetWrite {
    pub path: String,
    pub bytes: Vec<u8>,
}

#[derive(Clone, Debug, Default, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct FolderDelta {
    #[serde(default)]
    pub upsert_files: Vec<FolderFileWrite>,
    #[serde(default)]
    pub upsert_assets: Vec<FolderAssetWrite>,
    #[serde(default)]
    pub remove_paths: Vec<String>,
}

#[derive(Clone, Debug, serde::Serialize)]
pub(crate) struct FolderChangedEvent {
    pub path: String,
}

/// Snapshot digest per relative path so we can suppress watcher echoes after our own writes
/// without dropping rapid external modifications.
pub(crate) type SnapshotDigests = HashMap<String, u64>;

#[derive(Default)]
pub(crate) struct FolderSyncState {
    /// Serializes folder write/read operations per root so watcher never reads half-written deltas.
    io_lock: Mutex<()>,
    snapshots: Mutex<HashMap<PathBuf, SnapshotDigests>>,
}

impl FolderSyncState {
    pub fn record_snapshot(&self, root: &Path, digests: SnapshotDigests) {
        if let Ok(mut guard) = self.snapshots.lock() {
            guard.insert(root.to_path_buf(), digests);
        }
    }

    pub fn update_after_delta(
        &self,
        root: &Path,
        upserts: impl IntoIterator<Item = (String, u64)>,
        removals: impl IntoIterator<Item = String>,
    ) {
        if let Ok(mut guard) = self.snapshots.lock() {
            let entry = guard.entry(root.to_path_buf()).or_default();
            for path in removals {
                entry.remove(&path);
            }
            for (path, hash) in upserts {
                entry.insert(path, hash);
            }
        }
    }

    pub fn matches_snapshot(&self, root: &Path, current: &SnapshotDigests) -> bool {
        self.snapshots
            .lock()
            .ok()
            .and_then(|guard| guard.get(root).map(|prev| prev == current))
            .unwrap_or(false)
    }

    pub fn clear_snapshot(&self, root: &Path) {
        if let Ok(mut guard) = self.snapshots.lock() {
            guard.remove(root);
        }
    }
}

enum WatcherCmd {
    Watch(PathBuf),
    Stop,
}

pub(crate) struct FolderWatcher {
    tx: Mutex<Sender<WatcherCmd>>,
}

impl FolderWatcher {
    pub fn spawn(app: tauri::AppHandle, sync_state: Arc<FolderSyncState>) -> Self {
        let (tx, rx) = mpsc::channel::<WatcherCmd>();
        std::thread::spawn(move || watcher_loop(rx, app, sync_state));
        Self { tx: Mutex::new(tx) }
    }

    pub fn watch(&self, root: PathBuf) {
        if let Ok(tx) = self.tx.lock() {
            let _ = tx.send(WatcherCmd::Watch(root));
        }
    }

    pub fn stop(&self) {
        if let Ok(tx) = self.tx.lock() {
            let _ = tx.send(WatcherCmd::Stop);
        }
    }
}

fn digest_bytes(bytes: &[u8]) -> u64 {
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    bytes.len().hash(&mut hasher);
    bytes.hash(&mut hasher);
    hasher.finish()
}

fn is_valid_page_id(id: &str) -> bool {
    let bytes = id.as_bytes();
    if bytes.is_empty() || bytes.len() > 64 {
        return false;
    }
    if !bytes[0].is_ascii_lowercase() {
        return false;
    }
    bytes[1..]
        .iter()
        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || *b == b'-')
}

fn is_safe_asset_path(rel: &str) -> bool {
    if !rel.starts_with("assets/") || rel.len() <= 7 {
        return false;
    }
    if rel.chars().any(|c| {
        c == '\\' || c <= '\u{0020}' || matches!(c, '?' | '#' | '%' | ':')
    }) {
        return false;
    }
    rel.split('/')
        .all(|part| !part.is_empty() && part != "." && part != "..")
}

/// Only REA UI document files and assets inside a folder workspace may be read, written, or watched.
pub(crate) fn is_whitelisted_rel_path(rel: &str) -> bool {
    if rel.is_empty()
        || rel.starts_with('/')
        || rel.ends_with('/')
        || rel.contains('\\')
        || rel.chars().any(|c| c.is_control())
    {
        return false;
    }
    let parts: Vec<&str> = rel.split('/').collect();
    if parts.iter().any(|p| p.is_empty() || *p == "." || *p == "..") {
        return false;
    }
    match rel {
        "rea.json"
        | "components/main.components.tsx"
        | "design/system.json"
        | "agent/sessions.json"
        | "agent/system-sessions.json"
        | "editor/guides.json" => true,
        _ if parts.len() == 2 && parts[0] == "pages" => {
            parts[1]
                .strip_suffix(".page.tsx")
                .is_some_and(is_valid_page_id)
        }
        _ => is_safe_asset_path(rel),
    }
}

/// Validates that `rel` is whitelisted, contains no path traversal or symlinks along any prefix,
/// and resolves strictly inside `canonical_root`.
pub(crate) fn resolve_safe_path(
    canonical_root: &Path,
    rel: &str,
    must_exist: bool,
) -> Result<PathBuf, String> {
    if !is_whitelisted_rel_path(rel) {
        return Err(format!("路径不在允许的文档白名单内：{rel}"));
    }
    let rel_path = Path::new(rel);
    let mut current = canonical_root.to_path_buf();
    for component in rel_path.components() {
        let Component::Normal(seg) = component else {
            return Err(format!("不允许的路径片段：{rel}"));
        };
        current.push(seg);
        match std::fs::symlink_metadata(&current) {
            Ok(meta) => {
                if meta.file_type().is_symlink() {
                    return Err(format!("禁止访问符号链接：{rel}"));
                }
            }
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
                if must_exist {
                    return Err(format!("文件不存在：{rel}"));
                }
            }
            Err(err) => return Err(format!("检查路径失败（{rel}）：{err}")),
        }
    }

    if current.exists() {
        let resolved = std::fs::canonicalize(&current)
            .map_err(|e| format!("解析目标路径失败（{rel}）：{e}"))?;
        if !resolved.starts_with(canonical_root) {
            return Err(format!("路径越界：{rel}"));
        }
        return Ok(resolved);
    }

    // Target doesn't exist yet; verify the deepest existing ancestor stays inside `canonical_root`.
    let mut probe = current.clone();
    while let Some(parent) = probe.parent() {
        if parent.exists() {
            let resolved_parent = std::fs::canonicalize(parent)
                .map_err(|e| format!("解析父目录失败（{rel}）：{e}"))?;
            if !resolved_parent.starts_with(canonical_root) {
                return Err(format!("目标父目录越界：{rel}"));
            }
            break;
        }
        probe = parent.to_path_buf();
    }
    Ok(current)
}

fn ensure_dir_no_symlinks(canonical_root: &Path, rel_dir: &Path) -> Result<(), String> {
    let mut current = canonical_root.to_path_buf();
    for component in rel_dir.components() {
        let Component::Normal(seg) = component else {
            return Err("目录路径不合法。".into());
        };
        current.push(seg);
        match std::fs::symlink_metadata(&current) {
            Ok(meta) => {
                if meta.file_type().is_symlink() {
                    return Err("禁止写入符号链接目录。".into());
                }
                if !meta.is_dir() {
                    return Err("目标父路径不是目录。".into());
                }
            }
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => {
                std::fs::create_dir(&current)
                    .map_err(|e| format!("创建目录失败：{e}"))?;
            }
            Err(err) => return Err(format!("检查目录失败：{err}")),
        }
    }
    Ok(())
}

fn read_bounded(path: &Path, max_size: u64, rel: &str) -> Result<Vec<u8>, String> {
    use std::io::Read;
    let meta = std::fs::symlink_metadata(path).map_err(|e| format!("读取 {rel} 失败：{e}"))?;
    if meta.file_type().is_symlink() {
        return Err(format!("禁止访问符号链接：{rel}"));
    }
    if !meta.is_file() {
        return Err(format!("路径不是普通文件：{rel}"));
    }
    let file = std::fs::File::open(path).map_err(|e| format!("打开 {rel} 失败：{e}"))?;
    let mut bytes = Vec::new();
    file.take(max_size + 1)
        .read_to_end(&mut bytes)
        .map_err(|e| format!("读取 {rel} 失败：{e}"))?;
    if bytes.len() as u64 > max_size {
        return Err(format!("文件超过大小限制：{rel}"));
    }
    Ok(bytes)
}

fn collect_assets(
    canonical_root: &Path,
    dir: &Path,
    prefix: &str,
    depth: usize,
    total_bytes: &mut u64,
    out: &mut Vec<FolderAssetPayload>,
) -> Result<(), String> {
    if depth > 8 {
        return Err("assets 目录层级过深。".into());
    }
    let entries = std::fs::read_dir(dir).map_err(|e| format!("读取 assets 目录失败：{e}"))?;
    for entry in entries {
        let entry = entry.map_err(|e| format!("读取 assets 条目失败：{e}"))?;
        let name = entry.file_name().to_string_lossy().into_owned();
        if name.starts_with('.') {
            continue;
        }
        let rel = format!("{prefix}/{name}");
        let entry_path = entry.path();
        let meta = std::fs::symlink_metadata(&entry_path)
            .map_err(|e| format!("检查资源失败（{rel}）：{e}"))?;
        if meta.file_type().is_symlink() {
            return Err(format!("禁止访问符号链接：{rel}"));
        }
        if meta.is_dir() {
            collect_assets(canonical_root, &entry_path, &rel, depth + 1, total_bytes, out)?;
        } else if meta.is_file() {
            let safe = resolve_safe_path(canonical_root, &rel, true)?;
            let bytes = read_bounded(&safe, MAX_ASSET_FILE_SIZE, &rel)?;
            *total_bytes += bytes.len() as u64;
            if *total_bytes > MAX_TOTAL_FOLDER_BYTES {
                return Err("设计目录资源总大小超过 256MB 上限。".into());
            }
            out.push(FolderAssetPayload { path: rel, bytes });
        }
    }
    Ok(())
}

pub(crate) fn canonicalize_folder_root(path: &Path) -> Result<PathBuf, String> {
    let meta = std::fs::symlink_metadata(path)
        .map_err(|_| "所选目录不存在或无法访问。".to_string())?;
    if meta.file_type().is_symlink() {
        return Err("不支持将符号链接作为设计目录根路径。".into());
    }
    if !meta.is_dir() {
        return Err("请选择一个有效的文件夹。".into());
    }
    std::fs::canonicalize(path).map_err(|e| format!("解析目录路径失败：{e}"))
}

pub(crate) fn read_folder_document_inner(
    root: &Path,
    sync_state: &FolderSyncState,
) -> Result<FolderDocumentPayload, String> {
    let _io_guard = sync_state.io_lock.lock().map_err(|e| e.to_string())?;
    let canonical_root = canonicalize_folder_root(root)?;

    // Ensure `rea.json` exists and is not a symlink.
    let manifest_path = resolve_safe_path(&canonical_root, "rea.json", true)
        .map_err(|e| if e.contains("文件不存在") { "所选目录缺少 rea.json，不是有效的 REA UI 设计目录。".to_string() } else { e })?;

    let mut files = HashMap::new();
    let mut digests = SnapshotDigests::new();
    let mut total_bytes: u64 = 0;

    let manifest_bytes = read_bounded(&manifest_path, MAX_TEXT_FILE_SIZE, "rea.json")?;
    total_bytes += manifest_bytes.len() as u64;
    digests.insert("rea.json".into(), digest_bytes(&manifest_bytes));
    let manifest_text = String::from_utf8(manifest_bytes)
        .map_err(|_| "rea.json 不是合法的 UTF-8 文本。".to_string())?;
    files.insert("rea.json".into(), manifest_text);

    for fixed in [
        "components/main.components.tsx",
        "design/system.json",
        "agent/sessions.json",
        "agent/system-sessions.json",
        "editor/guides.json",
    ] {
        let candidate = canonical_root.join(fixed);
        if let Ok(meta) = std::fs::symlink_metadata(&candidate) {
            if meta.file_type().is_symlink() {
                return Err(format!("禁止访问符号链接：{fixed}"));
            }
            if meta.is_file() {
                let safe = resolve_safe_path(&canonical_root, fixed, true)?;
                let bytes = read_bounded(&safe, MAX_TEXT_FILE_SIZE, fixed)?;
                total_bytes += bytes.len() as u64;
                if total_bytes > MAX_TOTAL_FOLDER_BYTES {
                    return Err("设计目录文件总大小超过上限。".into());
                }
                digests.insert(fixed.into(), digest_bytes(&bytes));
                let text = String::from_utf8(bytes)
                    .map_err(|_| format!("{fixed} 不是合法的 UTF-8 文本。"))?;
                files.insert(fixed.into(), text);
            }
        }
    }

    let pages_dir = canonical_root.join("pages");
    if let Ok(meta) = std::fs::symlink_metadata(&pages_dir) {
        if meta.file_type().is_symlink() {
            return Err("禁止访问符号链接：pages".into());
        }
        if meta.is_dir() {
            let entries =
                std::fs::read_dir(&pages_dir).map_err(|e| format!("读取 pages 目录失败：{e}"))?;
            for entry in entries {
                let entry = entry.map_err(|e| format!("读取 pages 条目失败：{e}"))?;
                let file_name = entry.file_name().to_string_lossy().into_owned();
                let rel = format!("pages/{file_name}");
                if !is_whitelisted_rel_path(&rel) {
                    continue;
                }
                let safe = resolve_safe_path(&canonical_root, &rel, true)?;
                let bytes = read_bounded(&safe, MAX_TEXT_FILE_SIZE, &rel)?;
                total_bytes += bytes.len() as u64;
                if total_bytes > MAX_TOTAL_FOLDER_BYTES {
                    return Err("设计目录文件总大小超过上限。".into());
                }
                digests.insert(rel.clone(), digest_bytes(&bytes));
                let text = String::from_utf8(bytes)
                    .map_err(|_| format!("{rel} 不是合法的 UTF-8 文本。"))?;
                files.insert(rel, text);
            }
        }
    }

    let mut assets = Vec::new();
    let assets_dir = canonical_root.join("assets");
    if let Ok(meta) = std::fs::symlink_metadata(&assets_dir) {
        if meta.file_type().is_symlink() {
            return Err("禁止访问符号链接：assets".into());
        }
        if meta.is_dir() {
            collect_assets(
                &canonical_root,
                &assets_dir,
                "assets",
                1,
                &mut total_bytes,
                &mut assets,
            )?;
            for asset in &assets {
                digests.insert(asset.path.clone(), digest_bytes(&asset.bytes));
            }
        }
    }

    assets.sort_by(|a, b| a.path.cmp(&b.path));
    sync_state.record_snapshot(&canonical_root, digests);

    let name = canonical_root
        .file_name()
        .unwrap_or_default()
        .to_string_lossy()
        .into_owned();
    Ok(FolderDocumentPayload {
        name,
        path: canonical_root.to_string_lossy().into_owned(),
        files,
        assets,
    })
}

pub(crate) fn save_folder_delta_inner(
    root: &Path,
    delta: &FolderDelta,
    sync_state: &FolderSyncState,
) -> Result<usize, String> {
    let _io_guard = sync_state.io_lock.lock().map_err(|e| e.to_string())?;
    let canonical_root = canonicalize_folder_root(root)?;

    // Pre-validate every path in the delta before mutating anything on disk.
    let mut resolved_files = Vec::with_capacity(delta.upsert_files.len());
    for file in &delta.upsert_files {
        let abs = resolve_safe_path(&canonical_root, &file.path, false)?;
        resolved_files.push((file.path.clone(), abs, file.content.as_bytes()));
    }
    let mut resolved_assets = Vec::with_capacity(delta.upsert_assets.len());
    for asset in &delta.upsert_assets {
        if asset.bytes.len() as u64 > MAX_ASSET_FILE_SIZE {
            return Err(format!("资源超过 32MB 上限：{}", asset.path));
        }
        let abs = resolve_safe_path(&canonical_root, &asset.path, false)?;
        resolved_assets.push((asset.path.clone(), abs, asset.bytes.as_slice()));
    }
    let mut resolved_removals = Vec::with_capacity(delta.remove_paths.len());
    for rel in &delta.remove_paths {
        let abs = resolve_safe_path(&canonical_root, rel, false)?;
        resolved_removals.push((rel.clone(), abs));
    }

    let mut written = 0usize;
    let mut snapshot_upserts = Vec::new();
    let mut snapshot_removals = Vec::new();

    for (rel, abs, bytes) in resolved_files
        .into_iter()
        .chain(resolved_assets.into_iter())
    {
        if let Some(parent_rel) = Path::new(&rel).parent() {
            if !parent_rel.as_os_str().is_empty() {
                ensure_dir_no_symlinks(&canonical_root, parent_rel)?;
            }
        }
        let unchanged = std::fs::read(&abs).is_ok_and(|existing| existing == bytes);
        if !unchanged {
            crate::write_atomic(&abs, bytes)?;
            written += 1;
        }
        snapshot_upserts.push((rel, digest_bytes(bytes)));
    }

    for (rel, abs) in resolved_removals {
        match std::fs::symlink_metadata(&abs) {
            Ok(meta) => {
                if meta.file_type().is_symlink() {
                    return Err(format!("禁止删除符号链接：{rel}"));
                }
                if meta.is_file() {
                    std::fs::remove_file(&abs)
                        .map_err(|e| format!("删除文件失败（{rel}）：{e}"))?;
                    written += 1;
                }
            }
            Err(err) if err.kind() == std::io::ErrorKind::NotFound => {}
            Err(err) => return Err(format!("检查待删除文件失败（{rel}）：{err}")),
        }
        snapshot_removals.push(rel);
    }

    sync_state.update_after_delta(&canonical_root, snapshot_upserts, snapshot_removals);
    Ok(written)
}

/// Remove any stale whitelisted files in `pages/` or `assets/` or known metadata files that are
/// not present in the new document when executing "另存为文件夹…".
pub(crate) fn clean_stale_whitelisted_files(
    root: &Path,
    keep_paths: &HashSet<String>,
    sync_state: &FolderSyncState,
) -> Result<(), String> {
    let canonical_root = canonicalize_folder_root(root)?;
    if !canonical_root.join("rea.json").exists() {
        return Ok(());
    }
    let existing = read_folder_document_inner(&canonical_root, sync_state)?;
    let mut remove_paths = Vec::new();
    for path in existing.files.keys() {
        if !keep_paths.contains(path) {
            remove_paths.push(path.clone());
        }
    }
    for asset in existing.assets {
        if !keep_paths.contains(&asset.path) {
            remove_paths.push(asset.path);
        }
    }
    if !remove_paths.is_empty() {
        let delta = FolderDelta {
            remove_paths,
            ..Default::default()
        };
        save_folder_delta_inner(&canonical_root, &delta, sync_state)?;
    }
    Ok(())
}

fn scan_whitelisted_digests(canonical_root: &Path) -> Result<SnapshotDigests, String> {
    let mut digests = SnapshotDigests::new();
    let rea = resolve_safe_path(canonical_root, "rea.json", true)?;
    digests.insert("rea.json".into(), digest_bytes(&read_bounded(&rea, MAX_TEXT_FILE_SIZE, "rea.json")?));

    for fixed in [
        "components/main.components.tsx",
        "design/system.json",
        "agent/sessions.json",
        "agent/system-sessions.json",
        "editor/guides.json",
    ] {
        let candidate = canonical_root.join(fixed);
        if let Ok(meta) = std::fs::symlink_metadata(&candidate) {
            if meta.is_file() && !meta.file_type().is_symlink() {
                let bytes = read_bounded(&candidate, MAX_TEXT_FILE_SIZE, fixed)?;
                digests.insert(fixed.into(), digest_bytes(&bytes));
            }
        }
    }

    let pages_dir = canonical_root.join("pages");
    if let Ok(meta) = std::fs::symlink_metadata(&pages_dir) {
        if meta.is_dir() && !meta.file_type().is_symlink() {
            if let Ok(entries) = std::fs::read_dir(&pages_dir) {
                for entry in entries.flatten() {
                    let rel = format!("pages/{}", entry.file_name().to_string_lossy());
                    if is_whitelisted_rel_path(&rel) {
                        if let Ok(safe) = resolve_safe_path(canonical_root, &rel, true) {
                            if let Ok(bytes) = read_bounded(&safe, MAX_TEXT_FILE_SIZE, &rel) {
                                digests.insert(rel, digest_bytes(&bytes));
                            }
                        }
                    }
                }
            }
        }
    }

    let assets_dir = canonical_root.join("assets");
    if let Ok(meta) = std::fs::symlink_metadata(&assets_dir) {
        if meta.is_dir() && !meta.file_type().is_symlink() {
            let mut assets = Vec::new();
            let mut total = 0u64;
            if collect_assets(canonical_root, &assets_dir, "assets", 1, &mut total, &mut assets).is_ok() {
                for asset in assets {
                    digests.insert(asset.path, digest_bytes(&asset.bytes));
                }
            }
        }
    }
    Ok(digests)
}

pub(crate) fn detect_external_change(canonical_root: &Path, sync_state: &FolderSyncState) -> bool {
    let Ok(_io_guard) = sync_state.io_lock.lock() else {
        return false;
    };
    let Ok(current) = scan_whitelisted_digests(canonical_root) else {
        // E.g. external tool is mid-write or rea.json temporarily missing; let frontend reload & report!
        return true;
    };
    !sync_state.matches_snapshot(canonical_root, &current)
}

fn event_touches_whitelist(root: &Path, event: &Event) -> bool {
    if matches!(event.kind, EventKind::Access(_)) {
        return false;
    }
    if event.paths.is_empty() {
        return true;
    }
    for path in &event.paths {
        let Ok(rel) = path.strip_prefix(root) else {
            // On some platforms symlinks/case can alter prefix; inspect tail components conservatively.
            continue;
        };
        let rel_str = rel.to_string_lossy().replace('\\', "/");
        if rel_str.is_empty()
            || matches!(
                rel_str.as_str(),
                "pages" | "components" | "design" | "agent" | "editor" | "assets"
            )
            || is_whitelisted_rel_path(&rel_str)
        {
            return true;
        }
    }
    false
}

fn watcher_loop(
    rx: mpsc::Receiver<WatcherCmd>,
    app: tauri::AppHandle,
    sync_state: Arc<FolderSyncState>,
) {
    let mut active_root: Option<PathBuf> = None;
    let mut watcher: Option<RecommendedWatcher> = None;
    let (fs_tx, fs_rx) = mpsc::channel::<()>();
    let mut dirty = false;

    loop {
        while let Ok(cmd) = rx.try_recv() {
            match cmd {
                WatcherCmd::Stop => {
                    watcher = None;
                    active_root = None;
                    dirty = false;
                    while fs_rx.try_recv().is_ok() {}
                }
                WatcherCmd::Watch(root) => {
                    if active_root.as_ref() == Some(&root) && watcher.is_some() {
                        continue;
                    }
                    watcher = None;
                    dirty = false;
                    while fs_rx.try_recv().is_ok() {}
                    let root_for_cb = root.clone();
                    let tx_for_cb = fs_tx.clone();
                    match notify::recommended_watcher(move |res: notify::Result<Event>| {
                        if let Ok(event) = res {
                            if event_touches_whitelist(&root_for_cb, &event) {
                                let _ = tx_for_cb.send(());
                            }
                        }
                    }) {
                        Ok(mut w) => {
                            if w.watch(&root, RecursiveMode::Recursive).is_ok() {
                                active_root = Some(root);
                                watcher = Some(w);
                            } else {
                                active_root = None;
                            }
                        }
                        Err(_) => {
                            active_root = None;
                        }
                    }
                }
            }
        }

        if dirty {
            match fs_rx.recv_timeout(WATCH_DEBOUNCE) {
                Ok(()) => {
                    // Drain bursts and wait for a quiet 250ms window.
                    while fs_rx.try_recv().is_ok() {}
                }
                Err(RecvTimeoutError::Timeout) => {
                    dirty = false;
                    if let Some(root) = active_root.as_ref() {
                        if detect_external_change(root, &sync_state) {
                            let _ = app.emit(
                                "reaui-folder-changed",
                                FolderChangedEvent {
                                    path: root.to_string_lossy().into_owned(),
                                },
                            );
                        }
                    }
                }
                Err(RecvTimeoutError::Disconnected) => break,
            }
        } else {
            if fs_rx.try_recv().is_ok() {
                dirty = true;
                while fs_rx.try_recv().is_ok() {}
                continue;
            }
            match rx.recv_timeout(Duration::from_millis(60)) {
                Ok(WatcherCmd::Stop) => {
                    watcher = None;
                    active_root = None;
                    dirty = false;
                    while fs_rx.try_recv().is_ok() {}
                }
                Ok(WatcherCmd::Watch(root)) => {
                    if active_root.as_ref() != Some(&root) || watcher.is_none() {
                        watcher = None;
                        dirty = false;
                        while fs_rx.try_recv().is_ok() {}
                        let root_for_cb = root.clone();
                        let tx_for_cb = fs_tx.clone();
                        if let Ok(mut w) =
                            notify::recommended_watcher(move |res: notify::Result<Event>| {
                                if let Ok(event) = res {
                                    if event_touches_whitelist(&root_for_cb, &event) {
                                        let _ = tx_for_cb.send(());
                                    }
                                }
                            })
                        {
                            if w.watch(&root, RecursiveMode::Recursive).is_ok() {
                                active_root = Some(root);
                                watcher = Some(w);
                            }
                        }
                    }
                }
                Err(RecvTimeoutError::Timeout) => {}
                Err(RecvTimeoutError::Disconnected) => break,
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_workspace(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "rea-ui-folder-test-{}-{}-{}",
            name,
            std::process::id(),
            std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .unwrap()
                .as_nanos()
        ));
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn validates_whitelisted_relative_paths() {
        for valid in [
            "rea.json",
            "pages/main.page.tsx",
            "pages/user-profile-2.page.tsx",
            "components/main.components.tsx",
            "design/system.json",
            "agent/sessions.json",
            "agent/system-sessions.json",
            "editor/guides.json",
            "assets/img-1234.png",
            "assets/fonts/inter.woff2",
        ] {
            assert!(is_whitelisted_rel_path(valid), "{valid} should be allowed");
        }

        for invalid in [
            "",
            ".git/config",
            "README.md",
            "../secret.txt",
            "pages/../rea.json",
            "pages/sub/main.page.tsx",
            "pages/Main.page.tsx",
            "pages/bad_name.page.tsx",
            "assets/",
            "assets/bad space.png",
            "assets\\img.png",
            "/etc/passwd",
        ] {
            assert!(
                !is_whitelisted_rel_path(invalid),
                "{invalid} should be rejected"
            );
        }
    }

    #[test]
    fn rejects_traversal_and_symlinks() {
        let root = temp_workspace("symlink");
        let outside = temp_workspace("outside");
        let outside_file = outside.join("secret.tsx");
        std::fs::write(&outside_file, "secret").unwrap();
        std::fs::write(root.join("rea.json"), "{}").unwrap();
        std::fs::create_dir_all(root.join("pages")).unwrap();

        #[cfg(unix)]
        std::os::unix::fs::symlink(&outside_file, root.join("pages/main.page.tsx")).unwrap();

        let canonical_root = canonicalize_folder_root(&root).unwrap();
        assert!(resolve_safe_path(&canonical_root, "../secret.txt", false).is_err());
        #[cfg(unix)]
        {
            assert!(resolve_safe_path(&canonical_root, "pages/main.page.tsx", false).is_err());
            let sync = FolderSyncState::default();
            assert!(read_folder_document_inner(&root, &sync).is_err());
        }

        let _ = std::fs::remove_dir_all(&root);
        let _ = std::fs::remove_dir_all(&outside);
    }

    #[test]
    fn incremental_save_skips_unchanged_files_and_leaves_no_tmp() {
        let root = temp_workspace("incremental");
        std::fs::create_dir_all(root.join("pages")).unwrap();
        std::fs::write(root.join("rea.json"), r#"{"id":"doc_1"}"#).unwrap();
        std::fs::write(root.join("pages/main.page.tsx"), "main v1").unwrap();
        std::fs::write(root.join("pages/settings.page.tsx"), "settings v1").unwrap();
        std::fs::write(root.join("README.md"), "untouched").unwrap();

        let sync = FolderSyncState::default();
        let initial = read_folder_document_inner(&root, &sync).unwrap();
        assert_eq!(initial.files.len(), 3);
        assert!(!initial.files.contains_key("README.md"));

        let settings_mtime_before = std::fs::metadata(root.join("pages/settings.page.tsx"))
            .unwrap()
            .modified()
            .unwrap();
        std::thread::sleep(Duration::from_millis(20));

        let delta = FolderDelta {
            upsert_files: vec![
                FolderFileWrite {
                    path: "pages/main.page.tsx".into(),
                    content: "main v2".into(),
                },
                FolderFileWrite {
                    path: "pages/settings.page.tsx".into(),
                    content: "settings v1".into(),
                },
            ],
            upsert_assets: vec![],
            remove_paths: vec![],
        };
        let written = save_folder_delta_inner(&root, &delta, &sync).unwrap();
        assert_eq!(written, 1);
        assert_eq!(
            std::fs::read_to_string(root.join("pages/main.page.tsx")).unwrap(),
            "main v2"
        );
        assert_eq!(
            std::fs::read_to_string(root.join("README.md")).unwrap(),
            "untouched"
        );
        let settings_mtime_after = std::fs::metadata(root.join("pages/settings.page.tsx"))
            .unwrap()
            .modified()
            .unwrap();
        assert_eq!(settings_mtime_before, settings_mtime_after);

        // No temporary files remain after atomic write.
        let leftovers: Vec<_> = std::fs::read_dir(root.join("pages"))
            .unwrap()
            .filter_map(|e| e.ok())
            .filter(|e| e.file_name().to_string_lossy().ends_with(".tmp"))
            .collect();
        assert!(leftovers.is_empty());

        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn echo_suppression_filters_self_writes_and_detects_external_edits() {
        let root = temp_workspace("echo");
        std::fs::create_dir_all(root.join("pages")).unwrap();
        std::fs::write(root.join("rea.json"), r#"{"id":"doc_1"}"#).unwrap();
        std::fs::write(root.join("pages/main.page.tsx"), "v1").unwrap();

        let sync = FolderSyncState::default();
        let canonical_root = canonicalize_folder_root(&root).unwrap();
        let _ = read_folder_document_inner(&root, &sync).unwrap();

        // Editor writes v2 -> snapshot updated -> watcher must suppress echo.
        let delta = FolderDelta {
            upsert_files: vec![FolderFileWrite {
                path: "pages/main.page.tsx".into(),
                content: "v2".into(),
            }],
            ..Default::default()
        };
        save_folder_delta_inner(&root, &delta, &sync).unwrap();
        assert!(!detect_external_change(&canonical_root, &sync));

        // External tool writes v3 directly on disk -> watcher must detect change.
        std::fs::write(root.join("pages/main.page.tsx"), "v3").unwrap();
        assert!(detect_external_change(&canonical_root, &sync));

        let _ = std::fs::remove_dir_all(&root);
    }

    #[test]
    fn event_filter_ignores_non_whitelisted_files() {
        let root = Path::new("/tmp/workspace");
        let git_event = Event {
            kind: EventKind::Modify(notify::event::ModifyKind::Data(
                notify::event::DataChange::Any,
            )),
            paths: vec![root.join(".git/index"), root.join("README.md")],
            attrs: Default::default(),
        };
        assert!(!event_touches_whitelist(root, &git_event));

        let page_event = Event {
            kind: EventKind::Modify(notify::event::ModifyKind::Data(
                notify::event::DataChange::Any,
            )),
            paths: vec![root.join("pages/main.page.tsx")],
            attrs: Default::default(),
        };
        assert!(event_touches_whitelist(root, &page_event));
    }
}
