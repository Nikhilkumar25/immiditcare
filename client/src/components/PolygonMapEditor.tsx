import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, FeatureGroup, useMap } from 'react-leaflet';
import { EditControl } from 'react-leaflet-draw';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-draw/dist/leaflet.draw.css';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X } from 'lucide-react';
import type { ServiceableArea } from '@shared/schema';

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

function ExistingPolygonLoader({ geometry }: { geometry: any }) {
  const map = useMap();
  const layerRef = useRef<L.GeoJSON | null>(null);

  useEffect(() => {
    if (!geometry || !map) return;

    if (layerRef.current) {
      map.removeLayer(layerRef.current);
    }

    try {
      const geoJsonData = typeof geometry === 'string' ? JSON.parse(geometry) : geometry;
      const layer = L.geoJSON(geoJsonData, {
        style: {
          color: '#10b981',
          fillColor: '#10b981',
          fillOpacity: 0.2,
          weight: 2,
        },
      });
      layer.addTo(map);
      layerRef.current = layer;

      const bounds = layer.getBounds();
      if (bounds.isValid()) {
        map.fitBounds(bounds, { padding: [50, 50] });
      }
    } catch (e) {
      console.error('Error loading existing geometry:', e);
    }

    return () => {
      if (layerRef.current) {
        map.removeLayer(layerRef.current);
      }
    };
  }, [geometry, map]);

  return null;
}

export default function PolygonMapEditor({ open, onClose, onSave, area, mode }: PolygonMapEditorProps) {
  const [name, setName] = useState('');
  const [geometry, setGeometry] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const featureGroupRef = useRef<L.FeatureGroup>(null);

  useEffect(() => {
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
  }, [area, mode, open]);

  const handleCreated = (e: any) => {
    const layer = e.layer;
    const geoJSON = layer.toGeoJSON();
    setGeometry(geoJSON.geometry);
  };

  const handleEdited = (e: any) => {
    const layers = e.layers;
    layers.eachLayer((layer: any) => {
      const geoJSON = layer.toGeoJSON();
      setGeometry(geoJSON.geometry);
    });
  };

  const handleDeleted = () => {
    setGeometry(null);
  };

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
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: '100%', width: '100%' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <FeatureGroup ref={featureGroupRef}>
                <EditControl
                  position="topright"
                  onCreated={handleCreated}
                  onEdited={handleEdited}
                  onDeleted={handleDeleted}
                  draw={{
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
                  }}
                />
              </FeatureGroup>
              {mode === 'edit' && geometry && <ExistingPolygonLoader geometry={geometry} />}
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
