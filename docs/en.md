# SmartThings Find

Samsung SmartTag and Galaxy trackers: location and battery via SmartThings Find

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **SmartThings Find** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

1. Log in on [smartthingsfind.samsung.com](https://smartthingsfind.samsung.com) with your Samsung account.
2. In your browser's developer tools, copy the value of the `JSESSIONID` cookie of that site.
3. Paste it in **Session cookie** in the integration's Configuration tab, then click **Test the connection**.

Optional: the low battery threshold (20 % by default) and the refresh interval (5 minutes by default). The session expires from time to time: when the status turns red, paste a new cookie. The cookie is stored as a secret and never logged.

Samsung publishes no official API for SmartThings Find: the integration reads the same web service as the website, so it may stop working if Samsung changes it.

## Usage

Run a discovery in the Discovery tab: each tracker becomes a device with two features, its **battery** (%) and its **location** (`latitude,longitude`). Add them to your dashboards and scenes. The connection goes through Samsung's cloud (no local mode exists).

## Scenes and dashboards

- Triggers: **Tracker moved** (new location 50 m or more from the previous one; variables: name, latitude, longitude, distance) and **Tracker battery low** (variables: name, battery). Both can be filtered on one tracker.
- Actions: **Refresh the trackers** (output: count) and **Locate a tracker** (outputs: found, latitude, longitude, battery). These actions never fire the triggers.
- Widget **Trackers**: battery of each tracker, last location and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-smartthings-find/issues).
