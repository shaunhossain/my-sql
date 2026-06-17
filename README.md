# My-SPL Map Application

This is a React Native project created with [Expo](https://expo.dev) and [Expo Router](https://docs.expo.dev/router/introduction). The application primarily features an interactive map for rendering and managing real estate parcels using GeoJSON data.

## 🏗 Project Architecture & Implementation

The project is built using **React Native** and uses **Expo Router** for file-based routing. The main entry point screen is located at `src/app/index.tsx`, which renders a full-screen interactive map.

### 📦 Key Packages Used
- **`react-native` (v0.85.3)**: The underlying framework for building the native app.
- **`react` (v19.2.3)**: The core UI library.
- **`expo` (v56.0.12)**: The open-source platform for making universal native apps.
- **`expo-router` (v56.2.11)**: Handles the application's file-based routing mechanism.
- **`@maplibre/maplibre-react-native` (v11.3.4)**: The core library used for rendering the high-performance vector map, handling GeoJSON data sources, rendering polygons/points, and managing map interactions.
- **`expo-location` (v56.0.18)**: Used for requesting user location permissions and displaying the user's current location on the map.

### 🗺 How GeoJSON is Rendered
1. **Data Source**: The initial GeoJSON data is loaded from a local JSON file (`src/data/parcels.json`).
2. **State Management**: The application maintains two separate GeoJSON states:
   - `mapData`: Contains the raw GeoJSON FeatureCollection of polygons (the parcels).
   - `pointsData`: A dynamically generated FeatureCollection of points, extracted from the `Lon` and `Lat` properties of the original polygons. This is used to render center dots for each parcel.
3. **MapLibre Components**:
   - The `<Map>` component acts as the canvas, utilizing a custom style URL from the `.env` file (`EXPO_PUBLIC_STYLE_URL`).
   - `<GeoJSONSource>` components wrap the data states (`mapData` and `pointsData`).
   - `<Layer>` components dictate how the data looks. For the polygons, a `fill` layer (turquoise) and a `line` layer (pale yellow) are used. For the points, a `circle` layer is used where the color dynamically changes based on the `BookingStatus` property (e.g., yellow for 'Available', dark red for 'Sold').

### ✏️ How Polygon Values are Updated
The application allows users to interact with the parcels and update their properties in real-time:
1. **Map Interaction**: Tapping on the map triggers the `onPress` event handler (`handleMapPress`).
2. **Querying Features**: The app uses `mapRef.current.queryRenderedFeatures` to detect if the tapped coordinate intersects with any features on the `parcelsFill` or `pointsCircle` layers.
3. **Editing State**: If a parcel is tapped, its properties (like `OBJECTID`, `BookingStatus`, and `salePrice`) are loaded into the component's state, and an Edit Dialog Modal appears.
4. **Applying Updates**: In the modal, the user can modify the status and price. When "Save" is pressed (`handleSave`), the app finds the corresponding feature in both `mapData` and `pointsData` using its `OBJECTID`.
5. **Re-rendering**: The properties are mutated, and `setMapData` / `setPointsData` are called. This state update triggers the `<GeoJSONSource>` to refresh, instantly updating the map's visuals (like the circle color changing if the status was changed to 'Sold').

## 📄 Deep Dive: How `src/app/index.tsx` Works

The `HomeScreen` component in `src/app/index.tsx` is the engine of the interactive map. To fully understand its logic, it's best to break it down into data preparation, state management, user interaction, and rendering.

### 1. Data Preparation (Lines 12-22)
The application starts by importing a static JSON file (`parcels.json`). This file contains a GeoJSON `FeatureCollection` of **Polygons** (the boundaries of the land parcels). 

However, we also want to display a distinct status dot in the center of each parcel. MapLibre cannot easily render a center dot directly from a Polygon geometry using a circle layer. 
To solve this, before the component even mounts, we create `initialPointsData`:
- We map over every polygon feature in the JSON.
- We create a new GeoJSON `Point` feature for each one, extracting the `Lon` and `Lat` values from the polygon's properties to act as the point's coordinates.
- We copy over all the properties so the point shares the same data (like `BookingStatus` and `OBJECTID`) as its parent polygon.

### 2. State Management (Lines 27-32)
React state (`useState`) is used to make the map and UI dynamic:
- **`mapData`**: Holds the Polygon GeoJSON.
- **`pointsData`**: Holds the Point GeoJSON we just generated.
  > *Why put GeoJSON in state?* Because MapLibre's `<GeoJSONSource>` reacts to state changes. When we edit a parcel's properties later, calling `setMapData` forces the map engine to re-process and re-render the shapes with the new data.
- **`selectedFeature`**: When a user taps a parcel, its data is stored here. If this is *not* null, the Edit Modal pops up.
- **`editStatus` & `editPrice`**: These states act as a temporary holding area for the user's input inside the Edit Modal.

### 3. User Interaction: Tapping the Map (`handleMapPress`)
When the user taps the map, `handleMapPress` fires:
1. **Coordinate Extraction**: It grabs the physical `x, y` screen coordinates of the tap (`e.nativeEvent.point`).
2. **Spatial Querying**: It uses MapLibre's `queryRenderedFeatures` method. This asks the map engine: *"Are there any rendered shapes from the `parcelsFill` or `pointsCircle` layers under this exact pixel?"*
3. **Triggering the Modal**: If it finds a feature, it reads its `properties`. It then populates the `selectedFeature` state and sets the initial values for the `editStatus` and `editPrice` text fields. The modal instantly appears on screen.

### 4. Modifying Data: Saving Edits (`handleSave`)
When the user finishes editing and clicks "Save":
1. It grabs the unique `OBJECTID` of the parcel being edited.
2. **Updating the Polygon**: It creates a shallow copy of the `mapData` state, searches for the feature with the matching `OBJECTID`, and overwrites its `BookingStatus` and `salePrice`. It then commits this back via `setMapData(newMapData)`.
3. **Updating the Center Dot**: It does the exact same search-and-replace on the `pointsData` state to ensure the center dot stays perfectly synced with the polygon.
4. It clears the `selectedFeature`, closing the modal.

### 5. Rendering Pipeline: How Data Becomes Visuals
Inside the `<Map>` component, data is injected using Sources and visuals are styled using Layers:

*   **`<GeoJSONSource id="parcelsSource" data={mapData}>`**
    *   **`parcelsFill` Layer**: Takes the polygon geometries and fills them with a semi-transparent turquoise color.
    *   **`parcelsLine` Layer**: Draws a pale yellow outline around those same polygons.
*   **`<GeoJSONSource id="pointsSource" data={pointsData}>`**
    *   **`pointsCircle` Layer**: This is where **Data-Driven Styling** happens. Instead of a hardcoded color, the `circle-color` property uses a `match` expression. It dynamically looks at the `BookingStatus` property of every single point. If it's `'Available'`, it paints the dot yellow; if `'Sold'`, it paints it dark red. 
    *   *Because of this dynamic styling, when `handleSave` changes the state from 'Available' to 'Sold', MapLibre instantly and automatically repaints that specific dot dark red.*

---

## 🚀 Get Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the app:
   ```bash
   npx expo start
   ```

In the output, you'll find options to open the app in a
- [development build](https://docs.expo.dev/develop/development-builds/introduction/)
- [Android emulator](https://docs.expo.dev/workflow/android-studio-emulator/)
- [iOS simulator](https://docs.expo.dev/workflow/ios-simulator/)
- [Expo Go](https://expo.dev/go), a limited sandbox for trying out app development with Expo

You can start developing by editing the files inside the `src/app` directory. This project uses [file-based routing](https://docs.expo.dev/router/introduction).
