// Click the toolbar icon to turn raw mic on or off. Sites to run on = host_permissions in manifest.json.
const ID = "raw-mic";
const MATCHES = chrome.runtime.getManifest().host_permissions;

async function isOn() {
  const { enabled = true } = await chrome.storage.local.get("enabled");
  return enabled;
}

// Register or unregister the page script so it matches the saved state.
async function apply(on) {
  const registered = (await chrome.scripting.getRegisteredContentScripts({ ids: [ID] })).length > 0;
  if (on && !registered) {
    await chrome.scripting.registerContentScripts([{
      id: ID,
      matches: MATCHES,
      js: ["content.js"],
      runAt: "document_start",
      world: "MAIN",
      allFrames: true,
      matchOriginAsFallback: true,
    }]);
  } else if (!on && registered) {
    await chrome.scripting.unregisterContentScripts({ ids: [ID] });
  }
  await chrome.action.setBadgeText({ text: on ? "ON" : "OFF" });
  await chrome.action.setBadgeBackgroundColor({ color: on ? "#1a7f37" : "#6e7781" });
  await chrome.action.setTitle({ title: `OpenLine raw mic: ${on ? "on" : "off"} (click to turn ${on ? "off" : "on"})` });
}

async function toggle(tab) {
  const on = !(await isOn());
  await chrome.storage.local.set({ enabled: on });
  await apply(on);
  // The script must load before the site's own code, so reload a matching tab to apply the change.
  if (tab?.id && tab.url && MATCHES.some((m) => new RegExp("^" + m.replace(/[.]/g, "\\.").replace(/\*/g, ".*") + "$").test(tab.url)))
    chrome.tabs.reload(tab.id);
  return on;
}

chrome.action.onClicked.addListener(toggle);
chrome.runtime.onInstalled.addListener(async () => apply(await isOn()));
chrome.runtime.onStartup.addListener(async () => apply(await isOn()));
