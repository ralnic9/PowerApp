declare global {
  interface Window {
    google: typeof google;
  }
  
  namespace google {
    namespace maps {
      class Map {
        constructor(mapDiv: Element | null, opts?: MapOptions);
        setCenter(latLng: LatLng | LatLngLiteral): void;
        setZoom(zoom: number): void;
        getZoom(): number;
        getBounds(): LatLngBounds | undefined;
        fitBounds(bounds: LatLngBounds | LatLngBoundsLiteral): void;
        setMapTypeId(mapTypeId: MapTypeId): void;
        panTo(latLng: LatLng | LatLngLiteral): void;
        addListener(eventName: string, handler: Function): MapsEventListener;
        trafficLayer?: TrafficLayer;
      }
      
      class Marker {
        constructor(opts?: MarkerOptions);
        setPosition(position: LatLng | LatLngLiteral): void;
        setMap(map: Map | null): void;
        setTitle(title: string): void;
        setIcon(icon: string | Icon | Symbol): void;
        getPosition(): LatLng | undefined;
        addListener(eventName: string, handler: Function): MapsEventListener;
        infoWindow?: InfoWindow;
      }
      
      class InfoWindow {
        constructor(opts?: InfoWindowOptions);
        open(map?: Map, anchor?: MVCObject): void;
        close(): void;
        setContent(content: string | Node): void;
      }
      
      class LatLng {
        constructor(lat: number, lng: number);
        lat(): number;
        lng(): number;
      }
      
      class LatLngBounds {
        constructor(sw?: LatLng, ne?: LatLng);
        extend(point: LatLng): LatLngBounds;
        getCenter(): LatLng;
        getNorthEast(): LatLng;
        getSouthWest(): LatLng;
      }
      
      class Size {
        constructor(width: number, height: number, widthUnit?: string, heightUnit?: string);
        width: number;
        height: number;
      }
      
      class Point {
        constructor(x: number, y: number);
        x: number;
        y: number;
      }
      
      class TrafficLayer {
        constructor();
        setMap(map: Map | null): void;
      }
      
      interface MapOptions {
        center?: LatLng | LatLngLiteral;
        zoom?: number;
        mapTypeId?: MapTypeId;
        disableDefaultUI?: boolean;
        zoomControl?: boolean;
        mapTypeControl?: boolean;
        scaleControl?: boolean;
        streetViewControl?: boolean;
        rotateControl?: boolean;
        fullscreenControl?: boolean;
        styles?: MapTypeStyle[];
      }
      
      interface MarkerOptions {
        position?: LatLng | LatLngLiteral;
        map?: Map;
        title?: string;
        icon?: string | Icon | Symbol;
        draggable?: boolean;
        animation?: Animation;
      }
      
      interface InfoWindowOptions {
        content?: string | Node;
        maxWidth?: number;
        pixelOffset?: Size;
        position?: LatLng | LatLngLiteral;
        zIndex?: number;
      }
      
      interface LatLngLiteral {
        lat: number;
        lng: number;
      }
      
      interface LatLngBoundsLiteral {
        east: number;
        north: number;
        south: number;
        west: number;
      }
      
      interface Icon {
        url: string;
        scaledSize?: Size;
        anchor?: Point;
      }
      
      interface Symbol {
        path: string | SymbolPath;
        fillColor?: string;
        fillOpacity?: number;
        strokeColor?: string;
        strokeOpacity?: number;
        strokeWeight?: number;
        scale?: number;
      }
      
      interface Size {
        width: number;
        height: number;
      }
      
      interface Point {
        x: number;
        y: number;
      }
      
      interface MVCObject {}
      
      interface MapsEventListener {
        remove(): void;
      }
      
      interface MapTypeStyle {
        featureType?: string;
        elementType?: string;
        stylers?: MapTypeStyler[];
      }
      
      interface MapTypeStyler {
        visibility?: string;
        color?: string;
        weight?: number;
        [key: string]: any;
      }
      
      enum MapTypeId {
        HYBRID = 'hybrid',
        ROADMAP = 'roadmap',
        SATELLITE = 'satellite',
        TERRAIN = 'terrain'
      }
      
      enum Animation {
        BOUNCE = 1,
        DROP = 2
      }
      
      enum SymbolPath {
        CIRCLE = 0,
        FORWARD_CLOSED_ARROW = 1,
        FORWARD_OPEN_ARROW = 2,
        BACKWARD_CLOSED_ARROW = 3,
        BACKWARD_OPEN_ARROW = 4
      }
    }
  }
}

export {};
