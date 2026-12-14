use std::collections::HashMap;
use std::sync::{Mutex, OnceLock};

use raw_window_handle::{HasWindowHandle, RawWindowHandle};
use tauri::Runtime;
use windows::Win32::Foundation::{HWND, LPARAM, LRESULT, POINT, RECT, WPARAM};
use windows::Win32::Graphics::Dwm::{
    DwmExtendFrameIntoClientArea, DwmSetWindowAttribute, DWMWA_WINDOW_CORNER_PREFERENCE,
    DWMWCP_ROUND, DWM_WINDOW_CORNER_PREFERENCE,
};
use windows::Win32::Graphics::Gdi::{
    GetMonitorInfoW, MonitorFromWindow, ScreenToClient, MONITORINFO, MONITOR_DEFAULTTONEAREST,
};
use windows::Win32::UI::Controls::MARGINS;
use windows::Win32::UI::Shell::{DefSubclassProc, RemoveWindowSubclass, SetWindowSubclass};
use windows::Win32::UI::WindowsAndMessaging::{
    GetWindowLongPtrW, GetWindowRect, IsZoomed, PostMessageW, SetWindowLongPtrW, SetWindowPos,
    GWL_STYLE, HTBOTTOM, HTBOTTOMLEFT, HTBOTTOMRIGHT, HTLEFT, HTMAXBUTTON, HTRIGHT, HTTOP,
    HTTOPLEFT, HTTOPRIGHT, NCCALCSIZE_PARAMS, SC_MAXIMIZE, SC_RESTORE, SWP_FRAMECHANGED,
    SWP_NOACTIVATE, SWP_NOMOVE, SWP_NOSIZE, SWP_NOZORDER, WM_NCCALCSIZE, WM_NCDESTROY,
    WM_NCHITTEST, WM_NCLBUTTONDOWN, WM_NCLBUTTONUP, WM_SYSCOMMAND, WS_CAPTION, WS_MAXIMIZEBOX,
    WS_MINIMIZEBOX, WS_SYSMENU, WS_THICKFRAME,
};

use crate::error::{Error, Result};
use crate::models::{LogicalRect, TitlebarConfig};

const SUBCLASS_ID: usize = 0x5442_4152; // "TBAR"

#[derive(Debug, Clone)]
struct WindowSubclassState {
    resize_border: i32,
    snap_layout_enabled: bool,
    snap_button_rect: Option<RECT>,
    scale_factor: f64,
    subclassed: bool,
}

static WINDOW_STATES: OnceLock<Mutex<HashMap<isize, WindowSubclassState>>> = OnceLock::new();

fn states_map() -> &'static Mutex<HashMap<isize, WindowSubclassState>> {
    WINDOW_STATES.get_or_init(|| Mutex::new(HashMap::new()))
}

fn hwnd_from_window<R: Runtime>(window: &tauri::Window<R>) -> Result<HWND> {
    let handle = window
        .window_handle()
        .map_err(|e| Error::Platform(format!("failed to obtain window handle: {e}")))?;

    match handle.as_raw() {
        RawWindowHandle::Win32(win32) => Ok(HWND(win32.hwnd.get() as *mut core::ffi::c_void)),
        _ => Err(Error::Unsupported("not a Win32 window".into())),
    }
}

pub fn apply_titlebar<R: Runtime>(
    window: &tauri::Window<R>,
    config: &TitlebarConfig,
) -> Result<()> {
    let hwnd = hwnd_from_window(window)?;
    let scale_factor = window.scale_factor().unwrap_or(1.0);
    let key = hwnd.0 as isize;

    let need_subclass = {
        let mut map = states_map()
            .lock()
            .map_err(|_| Error::Platform("failed to lock Windows state map".into()))?;
        let entry = map.entry(key).or_insert(WindowSubclassState {
            resize_border: config.windows_resize_border,
            snap_layout_enabled: config.windows_snap_layout,
            snap_button_rect: None,
            scale_factor,
            subclassed: false,
        });
        entry.resize_border = config.windows_resize_border;
        entry.snap_layout_enabled = config.windows_snap_layout;
        entry.scale_factor = scale_factor;
        let should_install = !entry.subclassed;
        entry.subclassed = true;
        should_install
    };

    unsafe {
        let current_style = GetWindowLongPtrW(hwnd, GWL_STYLE);
        let desired_style = current_style
            | (WS_CAPTION.0 | WS_THICKFRAME.0 | WS_MAXIMIZEBOX.0 | WS_MINIMIZEBOX.0 | WS_SYSMENU.0)
                as isize;
        if desired_style != current_style {
            let _ = SetWindowLongPtrW(hwnd, GWL_STYLE, desired_style);
        }

        if config.windows_rounded_corners {
            let preference: DWM_WINDOW_CORNER_PREFERENCE = DWMWCP_ROUND;
            let _ = DwmSetWindowAttribute(
                hwnd,
                DWMWA_WINDOW_CORNER_PREFERENCE,
                &preference as *const _ as *const _,
                std::mem::size_of::<DWM_WINDOW_CORNER_PREFERENCE>() as u32,
            );
        }

        if config.windows_shadow {
            let margins = MARGINS {
                cxLeftWidth: 0,
                cxRightWidth: 0,
                cyTopHeight: 1,
                cyBottomHeight: 0,
            };
            let _ = DwmExtendFrameIntoClientArea(hwnd, &margins);
        }

        if need_subclass {
            let ok = SetWindowSubclass(hwnd, Some(titlebar_subclass_proc), SUBCLASS_ID, 0);
            if !ok.as_bool() {
                return Err(Error::Platform("SetWindowSubclass failed".into()));
            }
        }

        let _ = SetWindowPos(
            hwnd,
            HWND::default(),
            0,
            0,
            0,
            0,
            SWP_FRAMECHANGED | SWP_NOMOVE | SWP_NOSIZE | SWP_NOZORDER | SWP_NOACTIVATE,
        );
    }

    Ok(())
}

pub fn set_snap_layout_rect<R: Runtime>(
    window: &tauri::Window<R>,
    rect: Option<LogicalRect>,
) -> Result<()> {
    let hwnd = hwnd_from_window(window)?;
    let scale_factor = window.scale_factor().unwrap_or(1.0);
    let key = hwnd.0 as isize;

    let physical_rect = rect.map(|r| RECT {
        left: (r.x * scale_factor).round() as i32,
        top: (r.y * scale_factor).round() as i32,
        right: ((r.x + r.width) * scale_factor).round() as i32,
        bottom: ((r.y + r.height) * scale_factor).round() as i32,
    });

    let mut map = states_map()
        .lock()
        .map_err(|_| Error::Platform("failed to lock Windows state map".into()))?;
    if let Some(state) = map.get_mut(&key) {
        state.scale_factor = scale_factor;
        state.snap_button_rect = physical_rect;
    } else {
        map.insert(
            key,
            WindowSubclassState {
                resize_border: 6,
                snap_layout_enabled: true,
                snap_button_rect: physical_rect,
                scale_factor,
                subclassed: false,
            },
        );
    }

    Ok(())
}

unsafe extern "system" fn titlebar_subclass_proc(
    hwnd: HWND,
    u_msg: u32,
    w_param: WPARAM,
    l_param: LPARAM,
    u_id_subclass: usize,
    _dw_ref_data: usize,
) -> LRESULT {
    match u_msg {
        WM_NCCALCSIZE => {
            if w_param.0 != 0 && l_param.0 != 0 {
                let params = &mut *(l_param.0 as *mut NCCALCSIZE_PARAMS);
                if IsZoomed(hwnd).as_bool() {
                    let monitor = MonitorFromWindow(hwnd, MONITOR_DEFAULTTONEAREST);
                    let mut info = MONITORINFO {
                        cbSize: std::mem::size_of::<MONITORINFO>() as u32,
                        ..Default::default()
                    };
                    if GetMonitorInfoW(monitor, &mut info).as_bool() {
                        params.rgrc[0] = info.rcWork;
                    }
                }
                return LRESULT(0);
            }
            DefSubclassProc(hwnd, u_msg, w_param, l_param)
        }
        WM_NCHITTEST => {
            let screen_x = (l_param.0 & 0xFFFF) as i16 as i32;
            let screen_y = ((l_param.0 >> 16) & 0xFFFF) as i16 as i32;

            let snapshot = states_map()
                .lock()
                .ok()
                .and_then(|map| map.get(&(hwnd.0 as isize)).cloned());

            if let Some(state) = snapshot {
                if !IsZoomed(hwnd).as_bool() && state.resize_border > 0 {
                    let mut win_rect = RECT::default();
                    if GetWindowRect(hwnd, &mut win_rect).is_ok() {
                        let border = ((state.resize_border as f64) * state.scale_factor).round() as i32;
                        let on_left = screen_x >= win_rect.left && screen_x < win_rect.left + border;
                        let on_right =
                            screen_x <= win_rect.right && screen_x > win_rect.right - border;
                        let on_top = screen_y >= win_rect.top && screen_y < win_rect.top + border;
                        let on_bottom =
                            screen_y <= win_rect.bottom && screen_y > win_rect.bottom - border;

                        if on_top && on_left {
                            return LRESULT(HTTOPLEFT as isize);
                        }
                        if on_top && on_right {
                            return LRESULT(HTTOPRIGHT as isize);
                        }
                        if on_bottom && on_left {
                            return LRESULT(HTBOTTOMLEFT as isize);
                        }
                        if on_bottom && on_right {
                            return LRESULT(HTBOTTOMRIGHT as isize);
                        }
                        if on_top {
                            return LRESULT(HTTOP as isize);
                        }
                        if on_bottom {
                            return LRESULT(HTBOTTOM as isize);
                        }
                        if on_left {
                            return LRESULT(HTLEFT as isize);
                        }
                        if on_right {
                            return LRESULT(HTRIGHT as isize);
                        }
                    }
                }

                if state.snap_layout_enabled {
                    if let Some(btn_rect) = state.snap_button_rect {
                        let mut client_pt = POINT {
                            x: screen_x,
                            y: screen_y,
                        };
                        if ScreenToClient(hwnd, &mut client_pt).as_bool()
                            && client_pt.x >= btn_rect.left
                            && client_pt.x <= btn_rect.right
                            && client_pt.y >= btn_rect.top
                            && client_pt.y <= btn_rect.bottom
                        {
                            return LRESULT(HTMAXBUTTON as isize);
                        }
                    }
                }
            }

            DefSubclassProc(hwnd, u_msg, w_param, l_param)
        }
        WM_NCLBUTTONDOWN if w_param.0 == HTMAXBUTTON as usize => LRESULT(0),
        WM_NCLBUTTONUP if w_param.0 == HTMAXBUTTON as usize => {
            let cmd = if IsZoomed(hwnd).as_bool() {
                SC_RESTORE
            } else {
                SC_MAXIMIZE
            };
            let _ = PostMessageW(hwnd, WM_SYSCOMMAND, WPARAM(cmd as usize), LPARAM(0));
            LRESULT(0)
        }
        WM_NCDESTROY => {
            if let Ok(mut map) = states_map().lock() {
                map.remove(&(hwnd.0 as isize));
            }
            let _ = RemoveWindowSubclass(hwnd, Some(titlebar_subclass_proc), u_id_subclass);
            DefSubclassProc(hwnd, u_msg, w_param, l_param)
        }
        _ => DefSubclassProc(hwnd, u_msg, w_param, l_param),
    }
}
