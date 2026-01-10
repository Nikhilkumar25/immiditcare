import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, Polygon, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X, Pencil, Trash2, Check } from 'lucide-react';
import type { ServiceableArea } from '@shared/schema';

interface PolygonMapEditorProps {
  open: boolean;
  onClose: () => void;
  onSave: (data: { name: string; geometry: any }) => Promise<void>;
  area?: ServiceableArea | null;
  mode: 'create' | 'edit';
}

function PolygonDrawer({ 
  points,
  setPoints,
  isDrawing,
  setIsDrawing,
  existingGeometry,
}: { 
  points: L.LatLng[];
  setPoints: (pts: L.LatLng[]) => void;
  isDrawing: boolean;
  setIsDrawing: (val: boolean) => void;
  existingGeometry: any;
}) {
  const map = useMap();

  useMapEvents({
    click(e) {
      if (isDrawing) {
        setPoints([...points, e.latlng]);
      }
    },
  });

  useEffect(() => {
    if (existingGeometry && points.length === 0) {
      try {
        const geo = typeof existingGeometry === 'string' ? JSON.parse(existingGeometry) : existingGeometry;
        if (geo.coordinates && geo.coordinates[0]) {
          const coords = geo.coordinates[0].map((coord: number[]) => 
            L.latLng(coord[1], coord[0])
          );
          if (coords.length > 0) {
            coords.pop();
            setPoints(coords);
            const bounds = L.latLngBounds(coords);
            if (bounds.isValid()) {
              map.fitBounds(bounds, { padding: [50, 50] });
            }
          }
        }
      } catch (e) {
        console.error('Error parsing geometry:', e);
      }
    }
  }, [existingGeometry, map, points.length, setPoints]);

  return null;
}

function convertToGeoJSON(points: L.LatLng[]): any {
  if (points.length < 3) return null;
  
  const coordinates = points.map(p => [p.lng, p.lat]);
  coordinates.push([points[0].lng, points[0].lat]);
  
  return {
    type: 'Polygon',
    coordinates: [coordinates],
  };
}

export default function PolygonMapEditor({ open, onClose, onSave, area, mode }: PolygonMapEditorProps) {
  const [name, setName] = useState('');
  const [points, setPoints] = useState<L.LatLng[]>([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (area && mode === 'edit') {
      setName(area.name);
      setPoints([]);
    } else {
      setName('');
      setPoints([]);
    }
    setIsDrawing(false);
  }, [area, mode, open]);

  const handleSave = async () => {
    if (!name.trim()) {
      alert('Please enter an area name');
      return;
    }

    const geometry = convertToGeoJSON(points);
    if (!geometry) {
      alert('Please draw a polygon with at least 3 points');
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

  const handleClearPolygon = () => {
    setPoints([]);
  };

  const handleStartDrawing = () => {
    setIsDrawing(true);
    setPoints([]);
  };

  const handleFinishDrawing = () => {
    setIsDrawing(false);
  };

  const existingGeometry = mode === 'edit' && area?.geometry ? area.geometry : null;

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

          <div className="flex gap-2 items-center">
            {!isDrawing ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleStartDrawing}
                data-testid="button-start-drawing"
              >
                <Pencil className="w-4 h-4 mr-2" />
                Draw Polygon
              </Button>
            ) : (
              <Button
                type="button"
                variant="default"
                size="sm"
                onClick={handleFinishDrawing}
                disabled={points.length < 3}
                data-testid="button-finish-drawing"
              >
                <Check className="w-4 h-4 mr-2" />
                Finish Drawing ({points.length} points)
              </Button>
            )}
            {points.length > 0 && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={handleClearPolygon}
                data-testid="button-clear-polygon"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Clear
              </Button>
            )}
            {isDrawing && (
              <span className="text-sm text-blue-600 font-medium">
                Click on map to add points. Need at least 3 points.
              </span>
            )}
          </div>

          <div className="flex-1 rounded-lg overflow-hidden border border-gray-200 relative" style={{ minHeight: '400px' }}>
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: '100%', width: '100%', cursor: isDrawing ? 'crosshair' : 'grab' }}
              scrollWheelZoom={true}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <PolygonDrawer 
                points={points}
                setPoints={setPoints}
                isDrawing={isDrawing}
                setIsDrawing={setIsDrawing}
                existingGeometry={existingGeometry}
              />
              {points.length >= 3 && (
                <Polygon
                  positions={points}
                  pathOptions={{
                    color: '#10b981',
                    fillColor: '#10b981',
                    fillOpacity: 0.2,
                    weight: 2,
                  }}
                />
              )}
              {points.length > 0 && points.length < 3 && (
                <Polygon
                  positions={points}
                  pathOptions={{
                    color: '#f59e0b',
                    fillColor: '#f59e0b',
                    fillOpacity: 0.1,
                    weight: 2,
                    dashArray: '5, 5',
                  }}
                />
              )}
            </MapContainer>
          </div>

          <div className="text-sm text-gray-500">
            <p>
              <strong>Instructions:</strong> Click "Draw Polygon" then click on the map to add points. 
              Add at least 3 points to create a valid polygon. Click "Finish Drawing" when done.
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
            disabled={saving || !name.trim() || points.length < 3}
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
