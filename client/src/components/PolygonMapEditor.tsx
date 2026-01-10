import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
// leaflet-draw CSS loaded via CDN in index.html to avoid build issues
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X } from 'lucide-react';
import type { ServiceableArea } from '@shared/schema';

// Fix Leaflet icon paths
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

interface PolygonMapEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { name: string; geometry: any }) => Promise<void>;
  area?: ServiceableArea | null;
  mode: 'create' | 'edit';
}

function MapController({ geometry, onGeometryChange }: { geometry: any; onGeometryChange: (geo: any) => void }) {
  const map = useMap();
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const drawControlRef = useRef<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!map) return;

    let mounted = true;

    const initializeDrawControls = async () => {
      setLoading(true);
      setError(null);

      try {
        // Dynamically import leaflet-draw JS only (CSS is imported statically)
        await import('leaflet-draw');

        if (!mounted) return;

        // Check if Leaflet.draw is available
        if (!(L as any).Control?.Draw) {
          setError('Leaflet.draw failed to load. Please refresh the page.');
          setLoading(false);
          return;
        }

        // Create feature group for drawn items
        const drawnItems = new L.FeatureGroup();
        map.addLayer(drawnItems);
        drawnItemsRef.current = drawnItems;

        // Initialize draw control
        const drawControl = new (L.Control as any).Draw({
          position: 'topright',
          draw: {
            rectangle: false,
            circle: false,
            circlemarker: false,
            marker: false,
            polyline: false,
            polygon: {
              allowIntersection: false,
              showArea: true,
              shapeOptions: {
                color: '#10b981',
                fillColor: '#10b981',
                fillOpacity: 0.2,
                weight: 2,
              },
            },
          },
          edit: {
            featureGroup: drawnItems,
          },
        });
        map.addControl(drawControl);
        drawControlRef.current = drawControl;

        // Event handlers
        const onCreated = (e: any) => {
          const { layer } = e;
          drawnItems.addLayer(layer);
          const geoJSON = layer.toGeoJSON();
          onGeometryChange(geoJSON.geometry);
        };

        const onEdited = (e: any) => {
          const layers = e.layers;
          layers.eachLayer((layer: any) => {
            const geoJSON = layer.toGeoJSON();
            onGeometryChange(geoJSON.geometry);
          });
        };

        const onDeleted = () => {
          onGeometryChange(null);
        };

        map.on('draw:created', onCreated);
        map.on('draw:edited', onEdited);
        map.on('draw:deleted', onDeleted);

        // Load existing geometry if provided
        if (geometry && drawnItems) {
          const layer = L.geoJSON(geometry);
          layer.eachLayer((l) => {
            drawnItems.addLayer(l);
          });
          
          const bounds = layer.getBounds();
          if (bounds.isValid()) {
            map.fitBounds(bounds, { padding: [50, 50] });
          }
        } else {
          map.setView([20.5937, 78.9629], 5);
        }

        setLoading(false);

      } catch (err) {
        console.error('Error initializing map drawing controls:', err);
        if (mounted) {
          setError('Failed to load map controls. Please try again.');
          setLoading(false);
        }
      }
    };

    initializeDrawControls();

    // Cleanup
    return () => {
      mounted = false;
      if (drawControlRef.current) {
        try {
          map.removeControl(drawControlRef.current);
        } catch (e) {
          console.error('Error removing draw control:', e);
        }
      }
      if (drawnItemsRef.current) {
        try {
          map.removeLayer(drawnItemsRef.current);
        } catch (e) {
          console.error('Error removing drawn items:', e);
        }
      }
      map.off('draw:created');
      map.off('draw:edited');
      map.off('draw:deleted');
    };
  }, [map, retryKey]);

  // Update geometry when prop changes
  useEffect(() => {
    if (!drawnItemsRef.current) return;

    // Clear existing layers
    drawnItemsRef.current.clearLayers();

    // Add new geometry if provided
    if (geometry) {
      const layer = L.geoJSON(geometry);
      layer.eachLayer((l) => {
        drawnItemsRef.current?.addLayer(l);
      });
    }
  }, [geometry]);

  if (loading) {
    return (
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-blue-100 border border-blue-400 text-blue-700 px-4 py-3 rounded z-[1000] flex items-center gap-2">
        <Loader2 className="w-4 h-4 animate-spin" />
        <span>Loading map controls...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded z-[1000]">
        <p className="font-bold">Error Loading Map Controls</p>
        <p className="text-sm">{error}</p>
        <button
          onClick={() => setRetryKey(k => k + 1)}
          className="mt-2 px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return null;
}

export default function PolygonMapEditor({ open, onClose, onSave, area, mode }: PolygonMapEditorProps) {
  const [name, setName] = useState('');
  const [geometry, setGeometry] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (area && mode === 'edit') {
      setName(area.name);
      setGeometry(area.geometry ? JSON.parse(area.geometry as string) : null);
    } else {
      setName('');
      setGeometry(null);
    }
  }, [area, mode, open]);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter an area name');
      return;
    }

    if (!geometry) {
      alert('Please draw a polygon on the map');
      return;
    }

    setSaving(true);
    try {
      await onSave({ name: name.trim(), geometry });
      onClose();
    } catch (error) {
      console.error('Error saving area:', error);
      alert('Failed to save area. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>
            {mode === 'create' ? 'Create New Serviceable Area' : 'Edit Serviceable Area'}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col gap-4 overflow-hidden">
          <div className="space-y-2">
            <Label htmlFor="area-name">Area Name</Label>
            <Input
              id="area-name"
              placeholder="e.g., Koramangala, Bangalore"
              value={name}
              onChange={(e) => setName(e.target.value)}
              data-testid="input-area-name"
            />
          </div>

          <div className="flex-1 rounded-lg overflow-hidden border border-gray-200">
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapController geometry={geometry} onGeometryChange={setGeometry} />
            </MapContainer>
          </div>

          <div className="text-sm text-gray-500">
            <p>
              <strong>Instructions:</strong> Use the polygon tool on the right to draw the serviceable area boundary.
              Click to add points, double-click to finish. You can edit or delete the polygon after drawing.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={onClose}
            disabled={saving}
            data-testid="button-cancel-area"
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving || !name.trim() || !geometry}
            data-testid="button-save-area"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Save Area
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
