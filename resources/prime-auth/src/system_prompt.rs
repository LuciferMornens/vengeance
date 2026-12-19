use pa_core::prompts::system_prompt::{
    system_prompt_breakdown, BuildSystemPromptOptions, SegmentKind,
};
use pa_core::resources::LoadedResources;
use pa_core::settings::{Settings, SettingsManager};
use serde_json::{json, Value};

pub fn defaults() -> Value {
    // Only a replacement prompt and model extras select the static segments; neither is set, and
    // the in-memory settings and empty resources read no account or project files.
    let settings = SettingsManager::in_memory(&Settings::default());
    let resources = LoadedResources::default();
    let breakdown = system_prompt_breakdown(&BuildSystemPromptOptions {
        settings: &settings,
        resources: &resources,
        skills: &[],
        selected_tools: Vec::new(),
        model_prompt_extras: None,
        model_input: &[],
        cwd: String::new(),
        messages_path: None,
        generic_mcp_servers: Vec::new(),
        rlm_depth: 0,
        factory_child: None,
        refine_child: false,
        daemonless: false,
        cell_wait_budget: false,
        can_spawn: false,
    });
    let text = breakdown
        .segments
        .iter()
        .filter(|segment| segment.kind == SegmentKind::Static)
        .map(|segment| segment.text.as_str())
        .collect::<Vec<_>>()
        .join("\n\n");
    json!({ "text": text })
}

#[cfg(test)]
mod tests {
    use super::defaults;

    #[test]
    fn default_foundation_has_no_session_tail() {
        let result = defaults();
        let text = result["text"].as_str().expect("native foundation text");
        assert!(text.starts_with("# prime-agent harness"));
        assert!(!text.contains("Current working directory:"));
        assert!(!text.contains("Pre-installed Python packages:"));
    }
}
