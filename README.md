# My-SPL Map Application

This is a React Native project created with [Expo](https://expo.dev) and [Expo Router](https://docs.expo.dev/router/introduction). The application primarily features an interactive map for rendering and managing real estate parcels using GeoJSON data.

## 🏗 Project Architecture & Implementation

The project is built using **React Native** and uses **Expo Router** for file-based routing. The main entry point screen is located at `src/app/index.tsx`, which renders a full-screen interactive map.

### 📦 Key Packages Used
- **`@maplibre/maplibre-react-native`**: The core library used for rendering the high-performance vector map, handling GeoJSON data sources, rendering polygons/points, and managing map interactions.
- **`expo-location`**: Used for requesting user location permissions and displaying the user's current location on the map.
- **`expo-router`**: Handles the application's routing mechanism.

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
