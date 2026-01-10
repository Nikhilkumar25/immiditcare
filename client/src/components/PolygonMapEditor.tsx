import { useState, useEffect, useRef, useCallback } from 'react';
import { MapContainer, TileLayer, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, Save, X, AlertCircle } from 'lucide-react';
import type { ServiceableArea } from '@shared/schema';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const loadLeafletDraw = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    if ((L as any).Control?.Draw) {
      resolve();
      return;
    }

    const cssLink = document.createElement('link');
    cssLink.rel = 'stylesheet';
    cssLink.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.2/leaflet.draw.css';
    document.head.appendChild(cssLink);

    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet.draw/1.0.2/leaflet.draw.js';
    script.onload = () => {
      let attempts = 0;
      const check = () => {
        attempts++;
        if ((L as any).Control?.Draw) {
          resolve();
        } else if (attempts > 20) {
          reject(new Error('Leaflet.draw failed to initialize'));
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    };
    script.onerror = () => reject(new Error('Failed to load Leaflet.draw script'));
    document.head.appendChild(script);
  });
};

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
  mode,
  drawLoaded
}: { 
  geometry: any; 
  onGeometryChange: (geo: any) => void;
  mode: 'create' | 'edit';
  drawLoaded: boolean;
}) {
  const map = useMap();
  const drawnItemsRef = useRef<L.FeatureGroup | null>(null);
  const drawControlRef = useRef<any>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!map || !drawLoaded || initializedRef.current) return;

    const LDraw = L as any;
    if (!LDraw.Control?.Draw) {
      console.error('Leaflet.draw not available');
      return;
    }

    initializedRef.current = true;

    const drawnItems = new LDraw.FeatureGroup();
    map.addLayer(drawnItems);
    drawnItemsRef.current = drawnItems;

    const drawControl = new LDraw.Control.Draw({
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
        const layer = LDraw.geoJSON(geoData, {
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
  }, [map, geometry, onGeometryChange, mode, drawLoaded]);

  return null;
}

export default function PolygonMapEditor({ open, onClose, onSave, area, mode }: PolygonMapEditorProps) {
  const [name, setName] = useState('');
  const [geometry, setGeometry] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [mapKey, setMapKey] = useState(0);
  const [drawLoaded, setDrawLoaded] = useState(false);
  const [drawError, setDrawError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (open) {
      setLoading(true);
      setDrawLoaded(false);
      setDrawError(null);
      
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

      loadLeafletDraw()
        .then(() => {
          setDrawLoaded(true);
          setLoading(false);
        })
        .catch((err) => {
          console.error('Failed to load Leaflet.draw:', err);
          setDrawError('Drawing tools failed to load. Please refresh and try again.');
          setLoading(false);
        });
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

  const handleRetry = () => {
    setDrawError(null);
    setLoading(true);
    loadLeafletDraw()
      .then(() => {
        setDrawLoaded(true);
        setLoading(false);
        setMapKey(k => k + 1);
      })
      .catch((err) => {
        console.error('Retry failed:', err);
        setDrawError('Drawing tools failed to load. Please refresh the page.');
        setLoading(false);
      });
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
            {loading && (
              <div className="absolute inset-0 bg-white/80 flex items-center justify-center z-[1000]">
                <div className="flex items-center gap-2 text-gray-600">
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Loading drawing tools...</span>
                </div>
              </div>
            )}
            {drawError && (
              <div className="absolute inset-0 bg-white/90 flex items-center justify-center z-[1000]">
                <div className="flex flex-col items-center gap-2 text-red-600 p-4 text-center">
                  <AlertCircle className="w-8 h-8" />
                  <p>{drawError}</p>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleRetry}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            )}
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
                drawLoaded={drawLoaded}
              />
            </MapContainer>
          </div>

          <div className="text-sm text-gray-500">
            <p>
              <strong>Instructions:</strong> Click the polygon icon (pentagon shape) on the right side of the map to start drawing.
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
