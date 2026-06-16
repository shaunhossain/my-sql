import { Camera, GeoJSONSource, Layer, Map, MapRef, UserLocation } from '@maplibre/maplibre-react-native';
import * as Location from 'expo-location';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import parcelsDataJson from '../data/parcels.json';

const STYLE_URL = process.env.EXPO_PUBLIC_STYLE_URL as string;

const INITIAL_CENTER = [43.84630156, 26.44295636];

// Extract points from the polygon properties to create a native CircleLayer
const initialPointsData = {
  type: 'FeatureCollection',
  features: parcelsDataJson.features.map((f: any) => ({
    type: 'Feature',
    geometry: {
      type: 'Point',
      coordinates: [f.properties.Lon, f.properties.Lat]
    },
    properties: f.properties
  }))
};

export default function HomeScreen() {
  const mapRef = useRef<MapRef>(null);

  const [mapData, setMapData] = useState<any>(parcelsDataJson);
  const [pointsData, setPointsData] = useState<any>(initialPointsData);

  const [selectedFeature, setSelectedFeature] = useState<any>(null);
  const [editStatus, setEditStatus] = useState('');
  const [editPrice, setEditPrice] = useState('');

  useEffect(() => {
    (async () => {
      await Location.requestForegroundPermissionsAsync();
    })();
  }, []);

  const handleMapPress = async (e: any) => {
    console.log("Map pressed!");
    if (!mapRef.current) return;

    // MapLibre's press event has the native point
    const point = e?.nativeEvent?.point;
    if (!point) return;

    try {
      const features = await mapRef.current.queryRenderedFeatures(point, {
        layers: ['parcelsFill', 'pointsCircle'],
      });

      const feature = features?.[0];
      if (feature && feature.properties && feature.properties.OBJECTID) {
        setSelectedFeature(feature);
        setEditStatus(feature.properties.BookingStatus || '');
        setEditPrice(feature.properties.salePrice ? feature.properties.salePrice.toString() : '');
      }
    } catch (err) {
      console.log('Error querying features:', err);
    }
  };

  const handleSave = () => {
    if (!selectedFeature) return;

    const objectId = selectedFeature.properties.OBJECTID;

    // Update map polygons
    const newMapData = { ...mapData };
    const polyIndex = newMapData.features.findIndex((f: any) => f.properties.OBJECTID === objectId);
    if (polyIndex !== -1) {
      newMapData.features[polyIndex].properties.BookingStatus = editStatus;
      newMapData.features[polyIndex].properties.salePrice = parseFloat(editPrice) || 0;
    }
    setMapData(newMapData);

    // Update map points
    const newPointsData = { ...pointsData };
    const pointIndex = newPointsData.features.findIndex((f: any) => f.properties.OBJECTID === objectId);
    if (pointIndex !== -1) {
      newPointsData.features[pointIndex].properties.BookingStatus = editStatus;
      newPointsData.features[pointIndex].properties.salePrice = parseFloat(editPrice) || 0;
    }
    setPointsData(newPointsData);

    setSelectedFeature(null);
  };

  return (
    <View style={styles.container}>
      <Map
        ref={mapRef}
        onPress={handleMapPress}
        style={styles.map}
        mapStyle={STYLE_URL}
        logo={false}
      >
        <Camera
          center={INITIAL_CENTER as [number, number]}
          zoom={14}
          duration={0}
        />
        <UserLocation />

        <GeoJSONSource id="parcelsSource" data={mapData}>
          <Layer
            id="parcelsFill"
            type="fill"
            paint={{
              'fill-color': '#208b8b', // turquoise fill matching kepler
              'fill-opacity': 0.8,
            }}
          />
          <Layer
            id="parcelsLine"
            type="line"
            paint={{
              'line-color': '#dcb76d', // pale yellow line matching kepler
              'line-width': 1,
            }}
          />
        </GeoJSONSource>

        <GeoJSONSource id="pointsSource" data={pointsData}>
          <Layer
            id="pointsCircle"
            type="circle"
            paint={{
              'circle-radius': 5,
              'circle-color': [
                'match',
                ['get', 'BookingStatus'],
                'Available', '#facc15', // yellow dots
                'Sold', '#7f1d1d', // dark red dots
                '#ea580c' // orange dots
              ],
              'circle-stroke-width': 1,
              'circle-stroke-color': '#ffffff'
            }}
          />
        </GeoJSONSource>
      </Map>

      {/* Edit Dialog Modal */}
      <Modal
        visible={!!selectedFeature}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedFeature(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Update Unit {selectedFeature?.properties?.unitNo || 'Unknown'}
            </Text>

            <Text style={styles.label}>Booking Status</Text>
            <View style={styles.statusRow}>
              {['Available', 'Sold', 'Other'].map(status => (
                <TouchableOpacity
                  key={status}
                  style={[styles.statusBtn, editStatus === status && styles.statusBtnActive]}
                  onPress={() => setEditStatus(status)}
                >
                  <Text style={[styles.statusText, editStatus === status && styles.statusTextActive]}>{status}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.label}>Sale Price (SAR)</Text>
            <TextInput
              style={styles.input}
              value={editPrice}
              onChangeText={setEditPrice}
              keyboardType="numeric"
              placeholder="Enter price..."
              placeholderTextColor="#9ca3af"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setSelectedFeature(null)}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveBtnText}>Save</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4b5563',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1f2937',
    marginBottom: 24,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    marginHorizontal: 4,
    alignItems: 'center',
  },
  statusBtnActive: {
    backgroundColor: '#3b82f6',
    borderColor: '#3b82f6',
  },
  statusText: {
    fontSize: 14,
    color: '#4b5563',
    fontWeight: '500',
  },
  statusTextActive: {
    color: '#ffffff',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelBtnText: {
    color: '#6b7280',
    fontSize: 16,
    fontWeight: '600',
  },
  saveBtn: {
    backgroundColor: '#10b981',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  saveBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
});
