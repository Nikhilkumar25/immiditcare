import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw';
import 'leaflet-draw/dist/leaflet.draw.css';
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

  useEffect(() => {
    if (!map) return;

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
        edit: true,
        remove: true,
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

    map.on(L.Draw.Event.CREATED as any, onCreated);
    map.on(L.Draw.Event.EDITED as any, onEdited);
    map.on(L.Draw.Event.DELETED as any, onDeleted);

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

    // Cleanup
    return () => {
      if (drawControlRef.current) {
        map.removeControl(drawControlRef.current);
      }
      if (drawnItemsRef.current) {
        map.removeLayer(drawnItemsRef.current);
      }
      map.off(L.Draw.Event.CREATED as any, onCreated);
      map.off(L.Draw.Event.EDITED as any, onEdited);
      map.off(L.Draw.Event.DELETED as any, onDeleted);
    };
  }, [map]);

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
