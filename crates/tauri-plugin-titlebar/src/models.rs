use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrafficLightInset {
    pub x: f64,
    pub y: f64,
}

impl Default for TrafficLightInset {
    fn default() -> Self {
        Self { x: 14.0, y: 12.0 }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TrafficLightMetrics {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl TrafficLightMetrics {
    pub fn from_inset(inset: TrafficLightInset) -> Self {
        Self {
            x: inset.x,
            y: inset.y,
            // Three standard 12pt buttons with 8pt gaps (12*3 + 8*2 = 52) plus safety padding
            width: 68.0,
            height: 14.0,
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogicalRect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct TitlebarConfig {
    pub auto_apply: bool,
    pub macos_traffic_light_inset: TrafficLightInset,
    pub macos_titlebar_height: f64,
    pub windows_snap_layout: bool,
    pub windows_rounded_corners: bool,
    pub windows_shadow: bool,
    pub windows_resize_border: i32,
}

impl Default for TitlebarConfig {
    fn default() -> Self {
        Self {
            auto_apply: true,
            macos_traffic_light_inset: TrafficLightInset::default(),
            macos_titlebar_height: 38.0,
            windows_snap_layout: true,
            windows_rounded_corners: true,
            windows_shadow: true,
            windows_resize_border: 6,
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TitlebarApplyOptions {
    pub macos_traffic_light_inset: Option<TrafficLightInset>,
    pub macos_titlebar_height: Option<f64>,
    pub windows_snap_layout: Option<bool>,
    pub windows_rounded_corners: Option<bool>,
    pub windows_shadow: Option<bool>,
    pub windows_resize_border: Option<i32>,
}

impl TitlebarApplyOptions {
    pub fn merged_with(&self, base: &TitlebarConfig) -> TitlebarConfig {
        TitlebarConfig {
            auto_apply: base.auto_apply,
            macos_traffic_light_inset: self
                .macos_traffic_light_inset
                .unwrap_or(base.macos_traffic_light_inset),
            macos_titlebar_height: self
                .macos_titlebar_height
                .unwrap_or(base.macos_titlebar_height),
            windows_snap_layout: self
                .windows_snap_layout
                .unwrap_or(base.windows_snap_layout),
            windows_rounded_corners: self
                .windows_rounded_corners
                .unwrap_or(base.windows_rounded_corners),
            windows_shadow: self.windows_shadow.unwrap_or(base.windows_shadow),
            windows_resize_border: self
                .windows_resize_border
                .unwrap_or(base.windows_resize_border),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformInfo {
    pub os: String,
    pub traffic_light_inset: Option<TrafficLightMetrics>,
    pub supports_snap_layout: bool,
    pub uses_native_controls: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowStateSnapshot {
    pub is_maximized: bool,
    pub is_fullscreen: bool,
    pub is_focused: bool,
    pub is_minimized: bool,
    pub is_decorated: bool,
    pub scale_factor: f64,
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_titlebar_config_defaults_and_camel_case_serde() {
        let config = TitlebarConfig::default();
        assert!(config.auto_apply);
        assert_eq!(config.macos_traffic_light_inset, TrafficLightInset { x: 14.0, y: 12.0 });
        assert_eq!(config.macos_titlebar_height, 38.0);
        assert!(config.windows_snap_layout);
        assert!(config.windows_rounded_corners);
        assert!(config.windows_shadow);
        assert_eq!(config.windows_resize_border, 6);

        let json = serde_json::to_string(&config).expect("serialize config");
        assert!(json.contains("\"autoApply\":true"));
        assert!(json.contains("\"macosTrafficLightInset\":{\"x\":14.0,\"y\":12.0}"));
        assert!(json.contains("\"windowsSnapLayout\":true"));

        let parsed: TitlebarConfig = serde_json::from_str(&json).expect("deserialize config");
        assert_eq!(parsed, config);
    }

    #[test]
    fn test_partial_apply_options_merge() {
        let base = TitlebarConfig::default();
        let partial: TitlebarApplyOptions = serde_json::from_str(
            r#"{"macosTrafficLightInset":{"x":20,"y":16},"windowsSnapLayout":false}"#,
        )
        .expect("parse partial options");

        let merged = partial.merged_with(&base);
        assert_eq!(merged.macos_traffic_light_inset, TrafficLightInset { x: 20.0, y: 16.0 });
        assert_eq!(merged.macos_titlebar_height, 38.0);
        assert!(!merged.windows_snap_layout);
        assert!(merged.windows_rounded_corners);
    }

    #[test]
    fn test_platform_info_and_window_state_camel_case() {
        let info = PlatformInfo {
            os: "macos".to_string(),
            traffic_light_inset: Some(TrafficLightMetrics::from_inset(TrafficLightInset::default())),
            supports_snap_layout: false,
            uses_native_controls: true,
        };
        let json = serde_json::to_value(&info).expect("serialize platform info");
        assert_eq!(json["os"], "macos");
        assert_eq!(json["usesNativeControls"], true);
        assert_eq!(json["supportsSnapLayout"], false);
        assert_eq!(json["trafficLightInset"]["x"], 14.0);
        assert_eq!(json["trafficLightInset"]["width"], 68.0);

        let snapshot = WindowStateSnapshot {
            is_maximized: false,
            is_fullscreen: false,
            is_focused: true,
            is_minimized: false,
            is_decorated: true,
            scale_factor: 2.0,
        };
        let snap_json = serde_json::to_value(&snapshot).expect("serialize snapshot");
        assert_eq!(snap_json["isFocused"], true);
        assert_eq!(snap_json["scaleFactor"], 2.0);
    }
}
