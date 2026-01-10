import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, FeatureGroup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X } from 'lucide-react';
import type { ServiceableArea } from '@shared/schema';

declare global {
  interface Window {
    L: any;
  }
}

interface PolygonMapEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { name: string; geometry: any }) => Promise<void>;
  area?: ServiceableArea | null;
  mode: 'create' | 'edit';
}

function DrawController({ 
  geometry, 
  onGeometryChange,
  mode 
}: { 
  geometry: any; 
  onGeometryChange: (geo: any) => void;
  mode: 'create' | 'edit';
}) {
  const map = useMap();
  const drawnItemsRef = useRef<any>(null);
  const drawControlRef = useRef<any>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!map || initializedRef.current) return;

    const L = window.L;
    if (!L || !L.Control?.Draw) {
      console.error('Leaflet.draw not loaded from CDN');
      return;
    }

    initializedRef.current = true;

    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);
    drawnItemsRef.current = drawnItems;

    const drawControl = new L.Control.Draw({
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

    map.on('draw:created', (e: any) => {
      drawnItems.clearLayers();
      const layer = e.layer;
      drawnItems.addLayer(layer);
      const geoJSON = layer.toGeoJSON();
      onGeometryChange(geoJSON.geometry);
    });

    map.on('draw:edited', (e: any) => {
      e.layers.eachLayer((layer: any) => {
        const geoJSON = layer.toGeoJSON();
        onGeometryChange(geoJSON.geometry);
      });
    });

    map.on('draw:deleted', () => {
      onGeometryChange(null);
    });

    if (geometry && mode === 'edit') {
      try {
        const geoData = typeof geometry === 'string' ? JSON.parse(geometry) : geometry;
        const layer = L.geoJSON(geoData, {
          style: {
            color: '#10b981',
            fillColor: '#10b981',
            fillOpacity: 0.2,
            weight: 2,
          },
        });
        layer.eachLayer((l: any) => drawnItems.addLayer(l));
        
        const bounds = layer.getBounds();
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [50, 50] });
        }
      } catch (e) {
        console.error('Error loading geometry:', e);
      }
    } else {
      map.setView([20.5937, 78.9629], 5);
    }

    return () => {
      if (drawControlRef.current) {
        try { map.removeControl(drawControlRef.current); } catch (e) {}
      }
      if (drawnItemsRef.current) {
        try { map.removeLayer(drawnItemsRef.current); } catch (e) {}
      }
      map.off('draw:created');
      map.off('draw:edited');
      map.off('draw:deleted');
      initializedRef.current = false;
    };
  }, [map, geometry, onGeometryChange, mode]);

  return null;
}

export default function PolygonMapEditor({ open, onClose, onSave, area, mode }: PolygonMapEditorProps) {
  const [name, setName] = useState('');
  const [geometry, setGeometry] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  useEffect(() => {
    if (open) {
      if (area && mode === 'edit') {
        setName(area.name);
        try {
          const geo = area.geometry ? (typeof area.geometry === 'string' ? JSON.parse(area.geometry) : area.geometry) : null;
          setGeometry(geo);
        } catch {
          setGeometry(null);
        }
      } else {
        setName('');
        setGeometry(null);
      }
      setMapKey(k => k + 1);
    }
  }, [area, mode, open]);

  const handleGeometryChange = useCallback((geo: any) => {
    setGeometry(geo);
  }, []);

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

  if (!open) return null;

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

          <div className="flex-1 rounded-lg overflow-hidden border border-gray-200 relative" style={{ minHeight: '400px' }}>
            <MapContainer
              key={mapKey}
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <DrawController 
                geometry={geometry} 
                onGeometryChange={handleGeometryChange}
                mode={mode}
              />
            </MapContainer>
          </div>

          <div className="text-sm text-gray-500">
            <p>
              <strong>Instructions:</strong> Click the polygon icon on the right side of the map to start drawing.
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
