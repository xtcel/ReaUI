use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{Shutdown, TcpListener, TcpStream};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{Emitter, Manager};

const MAX_BODY_BYTES: usize = 8 * 1024 * 1024;
const RPC_TIMEOUT: Duration = Duration::from_secs(30);

#[derive(Clone, Debug, serde::Serialize, serde::Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct BridgeDiscovery {
    pub version: u32,
    pub pid: u32,
    pub port: u16,
    pub token: String,
    pub mode: String,
    pub app_version: String,
    pub started_at: String,
}

#[derive(Clone, Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct BridgeStatus {
    pub enabled: bool,
    pub running: bool,
    pub port: Option<u16>,
    pub discovery_path: String,
}

#[derive(Clone, Debug, serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct BridgeRequestEvent {
    id: String,
    method: String,
    params: serde_json::Value,
}

#[derive(Debug)]
pub(crate) struct BridgeRpcResponse {
    pub ok: bool,
    pub result: Option<serde_json::Value>,
    pub error: Option<String>,
}

struct RunningInstance {
    port: u16,
    stop_flag: Arc<AtomicBool>,
    discovery_path: PathBuf,
}

pub(crate) struct BridgeState {
    app: Mutex<Option<tauri::AppHandle>>,
    app_version: String,
    instance: Mutex<Option<RunningInstance>>,
    pending: Arc<Mutex<HashMap<String, mpsc::Sender<BridgeRpcResponse>>>>,
    seq: AtomicU64,
}

impl BridgeState {
    pub fn new(app_version: String) -> Self {
        Self {
            app: Mutex::new(None),
            app_version,
            instance: Mutex::new(None),
            pending: Arc::new(Mutex::new(HashMap::new())),
            seq: AtomicU64::new(1),
        }
    }

    pub fn attach_app(&self, handle: tauri::AppHandle) {
        if let Ok(mut guard) = self.app.lock() {
            *guard = Some(handle);
        }
    }

    pub fn status(&self) -> BridgeStatus {
        let discovery_path = discovery_file_path()
            .map(|p| p.to_string_lossy().into_owned())
            .unwrap_or_default();
        let guard = self.instance.lock().ok();
        let port = guard.as_ref().and_then(|g| g.as_ref().map(|i| i.port));
        BridgeStatus {
            enabled: port.is_some(),
            running: port.is_some(),
            port,
            discovery_path,
        }
    }

    pub fn set_enabled(&self, enabled: bool) -> Result<BridgeStatus, String> {
        if !enabled {
            self.stop();
            return Ok(self.status());
        }
        if self
            .instance
            .lock()
            .map_err(|e| e.to_string())?
            .is_some()
        {
            return Ok(self.status());
        }
        self.start()?;
        Ok(self.status())
    }

    pub fn start(&self) -> Result<(), String> {
        let mut guard = self.instance.lock().map_err(|e| e.to_string())?;
        if guard.is_some() {
            return Ok(());
        }
        let listener = TcpListener::bind("127.0.0.1:0")
            .map_err(|e| format!("无法绑定本地 Bridge 端口：{e}"))?;
        listener
            .set_nonblocking(true)
            .map_err(|e| format!("配置 Bridge 监听失败：{e}"))?;
        let port = listener
            .local_addr()
            .map_err(|e| format!("获取 Bridge 端口失败：{e}"))?
            .port();
        let token = generate_token();
        let discovery_path = discovery_file_path().ok_or("无法定位用户目录。")?;
        let started_at = iso_now();
        let discovery = BridgeDiscovery {
            version: 1,
            pid: std::process::id(),
            port,
            token: token.clone(),
            mode: "desktop".into(),
            app_version: self.app_version.clone(),
            started_at,
        };
        write_discovery_file(&discovery_path, &discovery)?;

        let stop_flag = Arc::new(AtomicBool::new(false));
        let thread_stop = stop_flag.clone();
        let thread_token = token.clone();
        let thread_pending = self.pending.clone();
        let app_handle = self.app.lock().ok().and_then(|g| g.clone());
        let app_version = self.app_version.clone();
        let seq_counter = Arc::new(AtomicU64::new(self.seq.fetch_add(1, Ordering::Relaxed)));

        std::thread::spawn(move || {
            while !thread_stop.load(Ordering::SeqCst) {
                match listener.accept() {
                    Ok((stream, _)) => {
                        let tok = thread_token.clone();
                        let pend = thread_pending.clone();
                        let app = app_handle.clone();
                        let ver = app_version.clone();
                        let seq = seq_counter.clone();
                        std::thread::spawn(move || {
                            handle_connection(stream, &tok, &ver, app.as_ref(), &pend, &seq);
                        });
                    }
                    Err(err) if err.kind() == std::io::ErrorKind::WouldBlock => {
                        std::thread::sleep(Duration::from_millis(40));
                    }
                    Err(_) => break,
                }
            }
        });

        *guard = Some(RunningInstance {
            port,
            stop_flag,
            discovery_path,
        });
        Ok(())
    }

    pub fn stop(&self) {
        let taken = self.instance.lock().ok().and_then(|mut g| g.take());
        if let Some(inst) = taken {
            inst.stop_flag.store(true, Ordering::SeqCst);
            let _ = TcpStream::connect(("127.0.0.1", inst.port)).map(|s| s.shutdown(Shutdown::Both));
            remove_discovery_if_owned(&inst.discovery_path);
        }
        if let Ok(mut pending) = self.pending.lock() {
            pending.clear();
        }
    }

    pub fn respond(&self, id: &str, response: BridgeRpcResponse) -> bool {
        let sender = self
            .pending
            .lock()
            .ok()
            .and_then(|mut map| map.remove(id));
        if let Some(tx) = sender {
            let _ = tx.send(response);
            return true;
        }
        false
    }
}

impl Drop for BridgeState {
    fn drop(&mut self) {
        self.stop();
    }
}

fn discovery_file_path() -> Option<PathBuf> {
    if let Ok(explicit) = std::env::var("REAUI_BRIDGE_FILE") {
        let trimmed = explicit.trim();
        if !trimmed.is_empty() {
            return Some(PathBuf::from(trimmed));
        }
    }
    let home = std::env::var_os("HOME")
        .or_else(|| std::env::var_os("USERPROFILE"))
        .map(PathBuf::from)?;
    Some(home.join(".reaui").join("bridge.json"))
}

fn write_discovery_file(path: &Path, info: &BridgeDiscovery) -> Result<(), String> {
    let parent = path.parent().ok_or("Bridge 发现文件路径无效。")?;
    std::fs::create_dir_all(parent).map_err(|e| format!("创建 ~/.reaui 目录失败：{e}"))?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        let _ = std::fs::set_permissions(parent, std::fs::Permissions::from_mode(0o700));
    }
    let bytes = serde_json::to_vec_pretty(info).map_err(|e| e.to_string())?;
    let name = path
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "bridge.json".into());
    let temp = parent.join(format!(".{name}.{}.tmp", std::process::id()));
    let write_res = (|| -> std::io::Result<()> {
        let mut file = std::fs::File::create(&temp)?;
        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            file.set_permissions(std::fs::Permissions::from_mode(0o600))?;
        }
        file.write_all(&bytes)?;
        file.sync_all()?;
        std::fs::rename(&temp, path)
    })();
    if write_res.is_err() {
        let _ = std::fs::remove_file(&temp);
    }
    write_res.map_err(|e| format!("写入 Bridge 发现文件失败：{e}"))
}

fn remove_discovery_if_owned(path: &Path) {
    let Ok(bytes) = std::fs::read(path) else {
        return;
    };
    let Ok(parsed) = serde_json::from_slice::<BridgeDiscovery>(&bytes) else {
        return;
    };
    if parsed.pid == std::process::id() {
        let _ = std::fs::remove_file(path);
    }
}

fn generate_token() -> String {
    let mut buf = [0u8; 32];
    #[cfg(unix)]
    let ok = std::fs::File::open("/dev/urandom")
        .and_then(|mut f| f.read_exact(&mut buf))
        .is_ok();
    #[cfg(not(unix))]
    let ok = false;

    if !ok {
        use std::hash::{BuildHasher, Hasher};
        for chunk in buf.chunks_exact_mut(8) {
            let state = std::collections::hash_map::RandomState::new();
            let mut hasher = state.build_hasher();
            let now = SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0);
            hasher.write_u128(now);
            hasher.write_u32(std::process::id());
            chunk.copy_from_slice(&hasher.finish().to_le_bytes());
        }
    }
    buf.iter().map(|b| format!("{b:02x}")).collect()
}

fn iso_now() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!("{secs}")
}

pub(crate) fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (x, y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

pub(crate) fn is_loopback_host(host: &str) -> bool {
    let h = host.trim().to_ascii_lowercase();
    if let Some(rest) = h.strip_prefix("[::1]") {
        return rest.is_empty() || (rest.starts_with(':') && rest[1..].chars().all(|c| c.is_ascii_digit()));
    }
    let (name, port) = match h.split_once(':') {
        Some((n, p)) => (n, Some(p)),
        None => (h.as_str(), None),
    };
    if let Some(p) = port {
        if p.is_empty() || !p.chars().all(|c| c.is_ascii_digit()) {
            return false;
        }
    }
    name == "127.0.0.1" || name == "localhost"
}

pub(crate) fn validate_request_headers(
    host: Option<&str>,
    origin: Option<&str>,
    sec_fetch_site: Option<&str>,
    auth: Option<&str>,
    expected_token: &str,
) -> Result<(), (u16, &'static str)> {
    if origin.is_some()
        || sec_fetch_site.is_some_and(|v| v.trim().eq_ignore_ascii_case("cross-site"))
    {
        return Err((403, "Forbidden: cross-origin requests are rejected"));
    }
    let Some(host_val) = host else {
        return Err((403, "Forbidden: missing Host header"));
    };
    if !is_loopback_host(host_val) {
        return Err((403, "Forbidden: non-loopback Host"));
    }
    let Some(auth_val) = auth else {
        return Err((401, "Unauthorized: missing Bearer token"));
    };
    let trimmed = auth_val.trim();
    let provided = trimmed
        .strip_prefix("Bearer ")
        .or_else(|| trimmed.strip_prefix("bearer "))
        .ok_or((401, "Unauthorized: invalid Authorization scheme"))?;
    if !constant_time_eq(provided.as_bytes(), expected_token.as_bytes()) {
        return Err((401, "Unauthorized: invalid token"));
    }
    Ok(())
}

fn write_http_json(stream: &mut TcpStream, status: u16, body: &serde_json::Value) {
    let status_text = match status {
        200 => "OK",
        400 => "Bad Request",
        401 => "Unauthorized",
        403 => "Forbidden",
        404 => "Not Found",
        405 => "Method Not Allowed",
        413 => "Payload Too Large",
        503 => "Service Unavailable",
        504 => "Gateway Timeout",
        _ => "Internal Server Error",
    };
    let payload = serde_json::to_vec(body).unwrap_or_else(|_| b"{}".to_vec());
    let header = format!(
        "HTTP/1.1 {status} {status_text}\r\nContent-Type: application/json; charset=utf-8\r\nContent-Length: {}\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n",
        payload.len()
    );
    let _ = stream.write_all(header.as_bytes());
    let _ = stream.write_all(&payload);
    let _ = stream.flush();
}

fn handle_connection(
    mut stream: TcpStream,
    expected_token: &str,
    app_version: &str,
    app: Option<&tauri::AppHandle>,
    pending: &Arc<Mutex<HashMap<String, mpsc::Sender<BridgeRpcResponse>>>>,
    seq: &Arc<AtomicU64>,
) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(5)));
    let Ok(cloned) = stream.try_clone() else {
        return;
    };
    let mut reader = BufReader::new(cloned);
    let mut request_line = String::new();
    if reader.read_line(&mut request_line).unwrap_or(0) == 0 {
        return;
    }
    let mut parts = request_line.split_whitespace();
    let method = parts.next().unwrap_or("");
    let path = parts.next().unwrap_or("");

    let mut headers: HashMap<String, String> = HashMap::new();
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).unwrap_or(0) == 0 {
            break;
        }
        let trimmed = line.trim_end_matches(['\r', '\n']);
        if trimmed.is_empty() {
            break;
        }
        if let Some((k, v)) = trimmed.split_once(':') {
            headers.insert(k.trim().to_ascii_lowercase(), v.trim().to_string());
        }
    }

    if let Err((status, msg)) = validate_request_headers(
        headers.get("host").map(String::as_str),
        headers.get("origin").map(String::as_str),
        headers.get("sec-fetch-site").map(String::as_str),
        headers.get("authorization").map(String::as_str),
        expected_token,
    ) {
        write_http_json(&mut stream, status, &serde_json::json!({ "ok": false, "error": msg }));
        return;
    }

    if method == "GET" && path == "/health" {
        write_http_json(
            &mut stream,
            200,
            &serde_json::json!({
                "ok": true,
                "mode": "desktop",
                "appVersion": app_version,
                "pid": std::process::id(),
            }),
        );
        return;
    }

    if method != "POST" || path != "/rpc" {
        write_http_json(
            &mut stream,
            if path != "/rpc" && path != "/health" { 404 } else { 405 },
            &serde_json::json!({ "ok": false, "error": "Unsupported endpoint or method" }),
        );
        return;
    }

    let content_length: usize = headers
        .get("content-length")
        .and_then(|v| v.parse::<usize>().ok())
        .unwrap_or(0);
    if content_length > MAX_BODY_BYTES {
        write_http_json(
            &mut stream,
            413,
            &serde_json::json!({ "ok": false, "error": "Request body too large" }),
        );
        return;
    }
    let mut body = vec![0u8; content_length];
    if content_length > 0 && reader.read_exact(&mut body).is_err() {
        write_http_json(
            &mut stream,
            400,
            &serde_json::json!({ "ok": false, "error": "Failed to read request body" }),
        );
        return;
    }
    let Ok(rpc) = serde_json::from_slice::<serde_json::Value>(&body) else {
        write_http_json(
            &mut stream,
            400,
            &serde_json::json!({ "ok": false, "error": "Invalid JSON body" }),
        );
        return;
    };
    let Some(rpc_method) = rpc.get("method").and_then(|m| m.as_str()) else {
        write_http_json(
            &mut stream,
            400,
            &serde_json::json!({ "ok": false, "error": "Missing RPC method" }),
        );
        return;
    };
    let params = rpc.get("params").cloned().unwrap_or(serde_json::Value::Null);

    let Some(app_handle) = app else {
        write_http_json(
            &mut stream,
            503,
            &serde_json::json!({ "ok": false, "error": "编辑器窗口尚未就绪" }),
        );
        return;
    };

    let req_id = format!("br_{}_{}", std::process::id(), seq.fetch_add(1, Ordering::Relaxed));
    let (tx, rx) = mpsc::channel();
    if let Ok(mut map) = pending.lock() {
        map.insert(req_id.clone(), tx);
    }

    let emitted = if let Some(window) = app_handle.get_webview_window("main") {
        window.emit(
            "reaui-bridge-request",
            BridgeRequestEvent {
                id: req_id.clone(),
                method: rpc_method.to_string(),
                params,
            },
        )
    } else {
        app_handle.emit(
            "reaui-bridge-request",
            BridgeRequestEvent {
                id: req_id.clone(),
                method: rpc_method.to_string(),
                params,
            },
        )
    };
    if let Err(err) = emitted {
        if let Ok(mut map) = pending.lock() {
            map.remove(&req_id);
        }
        write_http_json(
            &mut stream,
            503,
            &serde_json::json!({ "ok": false, "error": format!("投递画布请求失败：{err}") }),
        );
        return;
    }

    match rx.recv_timeout(RPC_TIMEOUT) {
        Ok(resp) => {
            if resp.ok {
                write_http_json(
                    &mut stream,
                    200,
                    &serde_json::json!({
                        "ok": true,
                        "result": resp.result.unwrap_or(serde_json::Value::Null)
                    }),
                );
            } else {
                write_http_json(
                    &mut stream,
                    200,
                    &serde_json::json!({
                        "ok": false,
                        "error": resp.error.unwrap_or_else(|| "画布操作失败".into())
                    }),
                );
            }
        }
        Err(_) => {
            if let Ok(mut map) = pending.lock() {
                map.remove(&req_id);
            }
            write_http_json(
                &mut stream,
                504,
                &serde_json::json!({ "ok": false, "error": "等待编辑器画布响应超时" }),
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_bearer_token_loopback_host_and_rejects_cross_origin() {
        let token = "secret-token-123";
        assert!(validate_request_headers(
            Some("127.0.0.1:49152"),
            None,
            None,
            Some("Bearer secret-token-123"),
            token
        )
        .is_ok());
        assert!(validate_request_headers(
            Some("localhost:49152"),
            None,
            None,
            Some("Bearer secret-token-123"),
            token
        )
        .is_ok());

        // Missing / wrong token -> 401
        assert_eq!(
            validate_request_headers(Some("127.0.0.1:49152"), None, None, None, token).unwrap_err().0,
            401
        );
        assert_eq!(
            validate_request_headers(Some("127.0.0.1:49152"), None, None, Some("Bearer wrong"), token)
                .unwrap_err()
                .0,
            401
        );

        // Cross-origin / external Host -> 403
        assert_eq!(
            validate_request_headers(
                Some("127.0.0.1:49152"),
                Some("https://evil.example"),
                None,
                Some("Bearer secret-token-123"),
                token
            )
            .unwrap_err()
            .0,
            403
        );
        assert_eq!(
            validate_request_headers(
                Some("127.0.0.1:49152"),
                None,
                Some("cross-site"),
                Some("Bearer secret-token-123"),
                token
            )
            .unwrap_err()
            .0,
            403
        );
        assert_eq!(
            validate_request_headers(
                Some("evil.example:49152"),
                None,
                None,
                Some("Bearer secret-token-123"),
                token
            )
            .unwrap_err()
            .0,
            403
        );
    }

    #[test]
    fn writes_discovery_file_with_restricted_permissions_and_cleans_up_by_pid() {
        let dir = std::env::temp_dir().join(format!("rea-bridge-test-{}", std::process::id()));
        let file = dir.join("bridge.json");
        let info = BridgeDiscovery {
            version: 1,
            pid: std::process::id(),
            port: 49999,
            token: "abc".into(),
            mode: "desktop".into(),
            app_version: "0.1.0".into(),
            started_at: "1".into(),
        };
        write_discovery_file(&file, &info).unwrap();
        assert!(file.is_file());

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            let mode = std::fs::metadata(&file).unwrap().permissions().mode() & 0o777;
            assert_eq!(mode, 0o600);
        }

        remove_discovery_if_owned(&file);
        assert!(!file.exists());
        let _ = std::fs::remove_dir_all(&dir);
    }

    #[test]
    fn health_endpoint_requires_auth_and_rejects_origin_over_real_tcp() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = listener.local_addr().unwrap().port();
        let pending = Arc::new(Mutex::new(HashMap::new()));
        let seq = Arc::new(AtomicU64::new(1));
        let token = "tok-xyz".to_string();

        let tok_clone = token.clone();
        std::thread::spawn(move || {
            for _ in 0..3 {
                if let Ok((stream, _)) = listener.accept() {
                    handle_connection(stream, &tok_clone, "0.1.0", None, &pending, &seq);
                }
            }
        });

        let send_raw = |req: &str| -> String {
            let mut s = TcpStream::connect(("127.0.0.1", port)).unwrap();
            s.write_all(req.as_bytes()).unwrap();
            let mut out = String::new();
            s.read_to_string(&mut out).unwrap();
            out
        };

        let unauth = send_raw(&format!("GET /health HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\n\r\n"));
        assert!(unauth.starts_with("HTTP/1.1 401"));

        let cross = send_raw(&format!(
            "GET /health HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nOrigin: https://evil.com\r\nAuthorization: Bearer {token}\r\n\r\n"
        ));
        assert!(cross.starts_with("HTTP/1.1 403"));

        let ok = send_raw(&format!(
            "GET /health HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nAuthorization: Bearer {token}\r\n\r\n"
        ));
        assert!(ok.starts_with("HTTP/1.1 200"));
        assert!(ok.contains("\"ok\":true"));
    }
}
