use std::collections::{HashMap, HashSet};
use std::sync::{Mutex, OnceLock};

use objc2_app_kit::{
    NSView, NSWindow, NSWindowButton, NSWindowStyleMask, NSWindowTitleVisibility,
};
use objc2_core_foundation::{CGPoint, CGRect};
use objc2_foundation::MainThreadMarker;
use raw_window_handle::{HasWindowHandle, RawWindowHandle};
use tauri::{Runtime, WindowEvent};

use crate::error::{Error, Result};
use crate::models::{TitlebarConfig, TrafficLightInset};

static WINDOW_INSETS: OnceLock<Mutex<HashMap<String, (TrafficLightInset, f64)>>> = OnceLock::new();
static HOOKED_WINDOWS: OnceLock<Mutex<HashSet<String>>> = OnceLock::new();

fn insets_map() -> &'static Mutex<HashMap<String, (TrafficLightInset, f64)>> {
    WINDOW_INSETS.get_or_init(|| Mutex::new(HashMap::new()))
}

fn hooked_windows() -> &'static Mutex<HashSet<String>> {
    HOOKED_WINDOWS.get_or_init(|| Mutex::new(HashSet::new()))
}

pub fn apply_titlebar<R: Runtime>(
    window: &tauri::Window<R>,
    config: &TitlebarConfig,
) -> Result<()> {
    {
        let mut map = insets_map()
            .lock()
            .map_err(|_| Error::Platform("failed to lock traffic light inset state".into()))?;
        map.insert(
            window.label().to_string(),
            (config.macos_traffic_light_inset, config.macos_titlebar_height),
        );
    }

    ensure_window_event_hook(window);

    let win = window.clone();
    let inset = config.macos_traffic_light_inset;
    let titlebar_height = config.macos_titlebar_height;

    window.run_on_main_thread(move || {
        configure_ns_window(&win);
        position_traffic_lights_on_main(&win, inset, titlebar_height);
    })?;

    Ok(())
}

pub fn set_traffic_light_inset<R: Runtime>(
    window: &tauri::Window<R>,
    inset: TrafficLightInset,
    titlebar_height: f64,
) -> Result<()> {
    {
        let mut map = insets_map()
            .lock()
            .map_err(|_| Error::Platform("failed to lock traffic light inset state".into()))?;
        map.insert(window.label().to_string(), (inset, titlebar_height));
    }

    ensure_window_event_hook(window);

    let win = window.clone();
    window.run_on_main_thread(move || {
        position_traffic_lights_on_main(&win, inset, titlebar_height);
    })?;

    Ok(())
}

fn ensure_window_event_hook<R: Runtime>(window: &tauri::Window<R>) {
    let label = window.label().to_string();
    if let Ok(mut hooked) = hooked_windows().lock() {
        if !hooked.insert(label.clone()) {
            return;
        }
    } else {
        return;
    }

    let win = window.clone();
    window.on_window_event(move |event| match event {
        WindowEvent::Resized(_)
        | WindowEvent::ScaleFactorChanged { .. }
        | WindowEvent::Focused(_) => {
            let stored = insets_map()
                .lock()
                .ok()
                .and_then(|map| map.get(&label).copied());
            if let Some((inset, height)) = stored {
                let win_inner = win.clone();
                let _ = win.run_on_main_thread(move || {
                    position_traffic_lights_on_main(&win_inner, inset, height);
                });
            }
        }
        WindowEvent::Destroyed => {
            if let Ok(mut map) = insets_map().lock() {
                map.remove(&label);
            }
            if let Ok(mut hooked) = hooked_windows().lock() {
                hooked.remove(&label);
            }
        }
        _ => {}
    });
}

fn get_ns_window<R: Runtime>(
    window: &tauri::Window<R>,
    _mtm: MainThreadMarker,
) -> Option<objc2::rc::Retained<NSWindow>> {
    let handle = window.window_handle().ok()?;
    match handle.as_raw() {
        RawWindowHandle::AppKit(appkit) => {
            let view_ptr = appkit.ns_view.as_ptr() as *const NSView;
            if view_ptr.is_null() {
                return None;
            }
            // SAFETY: Obtained from Tauri's live AppKit window handle on the main thread.
            let ns_view = unsafe { &*view_ptr };
            ns_view.window()
        }
        _ => None,
    }
}

fn configure_ns_window<R: Runtime>(window: &tauri::Window<R>) {
    let Some(mtm) = MainThreadMarker::new() else {
        return;
    };
    let Some(ns_window) = get_ns_window(window, mtm) else {
        return;
    };

    let current_mask = ns_window.styleMask();
    if !current_mask.contains(NSWindowStyleMask::FullSizeContentView) {
        ns_window.setStyleMask(current_mask | NSWindowStyleMask::FullSizeContentView);
    }
    ns_window.setTitlebarAppearsTransparent(true);
    ns_window.setTitleVisibility(NSWindowTitleVisibility::Hidden);
}

fn position_traffic_lights_on_main<R: Runtime>(
    window: &tauri::Window<R>,
    inset: TrafficLightInset,
    titlebar_height: f64,
) {
    if window.is_fullscreen().unwrap_or(false) {
        return;
    }

    let Some(mtm) = MainThreadMarker::new() else {
        return;
    };
    let Some(ns_window) = get_ns_window(window, mtm) else {
        return;
    };

    let Some(close_btn) = ns_window.standardWindowButton(NSWindowButton::CloseButton) else {
        return;
    };
    let Some(mini_btn) = ns_window.standardWindowButton(NSWindowButton::MiniaturizeButton) else {
        return;
    };
    let Some(zoom_btn) = ns_window.standardWindowButton(NSWindowButton::ZoomButton) else {
        return;
    };

    let close_frame = close_btn.frame();
    let mini_frame = mini_btn.frame();
    let spacing = {
        let delta = mini_frame.origin.x - close_frame.origin.x;
        if delta > 0.0 {
            delta
        } else {
            20.0
        }
    };

    let btn_height = close_frame.size.height.max(12.0);
    let desired_container_height = titlebar_height.max(inset.y + btn_height + 6.0);

    // SAFETY: Running on main thread with live AppKit button views owned by the window.
    let titlebar_view = unsafe { close_btn.superview() };
    if let Some(titlebar_view) = titlebar_view {
        // SAFETY: Titlebar view is alive on main thread during layout update.
        let container_view = unsafe { titlebar_view.superview() };
        if let Some(container_view) = container_view {
            let window_frame = ns_window.frame();
            let mut container_frame = container_view.frame();
            let target_y = (window_frame.size.height - desired_container_height).max(0.0);
            if (container_frame.size.height - desired_container_height).abs() > 0.5
                || (container_frame.origin.y - target_y).abs() > 0.5
            {
                container_frame = CGRect::new(
                    CGPoint::new(container_frame.origin.x, target_y),
                    objc2_core_foundation::CGSize::new(
                        container_frame.size.width,
                        desired_container_height,
                    ),
                );
                container_view.setFrame(container_frame);
            }
        }

        let super_frame = titlebar_view.frame();
        let y = (super_frame.size.height - inset.y - btn_height).max(0.0);

        close_btn.setFrameOrigin(CGPoint::new(inset.x, y));
        mini_btn.setFrameOrigin(CGPoint::new(inset.x + spacing, y));
        zoom_btn.setFrameOrigin(CGPoint::new(inset.x + spacing * 2.0, y));
    }
}
