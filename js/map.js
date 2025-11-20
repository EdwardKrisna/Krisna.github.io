// Map initialization and core functionality

let map;
let marker;

/**
 * Initialize the MapLibre GL map
 */
function initMap() {
    try {
        // Get tile source configuration
        const tileSource = CONFIG.TILE_SOURCES[CONFIG.TILE_SERVICE];

        // Create map style object
        const mapStyle = {
            version: 8,
            sources: {
                'osm-tiles': tileSource
            },
            layers: [{
                id: 'osm-tiles-layer',
                type: 'raster',
                source: 'osm-tiles',
                minzoom: 0,
                maxzoom: 22
            }]
        };

        // Create map instance
        map = new maplibregl.Map({
            container: 'map',
            style: mapStyle,
            center: CONFIG.MAP_CENTER,
            zoom: CONFIG.MAP_ZOOM,
            pitch: CONFIG.MAP_PITCH,
            bearing: CONFIG.MAP_BEARING
        });

        // Add navigation controls
        map.addControl(new maplibregl.NavigationControl(), 'top-right');

        // Add scale control
        map.addControl(new maplibregl.ScaleControl({
            maxWidth: 100,
            unit: 'metric'
        }), 'bottom-right');

        // Add fullscreen control
        map.addControl(new maplibregl.FullscreenControl(), 'top-right');

        // Event: Map loaded
        map.on('load', () => {
            console.log('Map loaded successfully');

            // Load initial data layers
            loadSampleData();

            // Setup event listeners
            setupEventListeners();
        });

        // Event: Mouse move - update coordinates
        map.on('mousemove', (e) => {
            const coords = e.lngLat;
            document.getElementById('coordinates').innerHTML =
                `Lng: ${coords.lng.toFixed(4)}, Lat: ${coords.lat.toFixed(4)}`;
        });

        // Event: Click - show marker
        map.on('click', (e) => {
            const coords = e.lngLat;
            console.log('Clicked at:', coords);

            // Add or update marker
            if (marker) {
                marker.setLngLat([coords.lng, coords.lat]);
            } else {
                marker = new maplibregl.Marker({ color: CONFIG.COLORS.point })
                    .setLngLat([coords.lng, coords.lat])
                    .addTo(map);
            }
        });

        // Event: Error handling (log only, no notifications)
        map.on('error', (e) => {
            // Log to console for debugging but don't show notifications
            // Map errors are usually tile loading issues which are normal
            console.warn('Map event:', e);
        });

    } catch (error) {
        console.error('Failed to initialize map:', error);
        showNotification('Failed to initialize map. Check console for details.', 'error');
    }
}

/**
 * Load sample GeoJSON data
 */
function loadSampleData() {
    fetch(CONFIG.DATA_SOURCES.samplePoints)
        .then(response => {
            if (!response.ok) {
                throw new Error('Failed to load pasar_bandung.geojson data');
            }
            return response.json();
        })
        .then(data => {
            console.log('Pasar Bandung data loaded:', data);
            addDataToMap(data);
            showNotification('Pasar Bandung data loaded successfully', 'success');
        })
        .catch(error => {
            console.error('Error loading pasar_bandung.geojson:', error);
            showNotification('Failed to load pasar_bandung.geojson. Please ensure the file exists.', 'error');
        });
}

/**
 * Add GeoJSON data to map
 */
function addDataToMap(data) {
    // Add points source
    map.addSource('sample-points', {
        type: 'geojson',
        data: data
    });

    // Add points layer
    addPointsLayer();

    // Fit map to data bounds
    fitMapToBounds('sample-points');
}


/**
 * Fit map to the bounds of a data source
 */
function fitMapToBounds(sourceId) {
    const source = map.getSource(sourceId);
    if (!source) return;

    const data = source._data;
    if (!data || !data.features || data.features.length === 0) return;

    const bounds = new maplibregl.LngLatBounds();

    data.features.forEach(feature => {
        if (feature.geometry.type === 'Point') {
            bounds.extend(feature.geometry.coordinates);
        } else if (feature.geometry.type === 'Polygon' || feature.geometry.type === 'LineString') {
            feature.geometry.coordinates.forEach(coord => {
                if (Array.isArray(coord[0])) {
                    coord.forEach(c => bounds.extend(c));
                } else {
                    bounds.extend(coord);
                }
            });
        }
    });

    map.fitBounds(bounds, {
        padding: 50,
        maxZoom: 15
    });
}

/**
 * Setup event listeners for UI controls
 */
function setupEventListeners() {
    // Layer toggles
    document.getElementById('layer-points')?.addEventListener('change', (e) => {
        toggleLayer('points-layer', e.target.checked);
    });

    document.getElementById('layer-buffer')?.addEventListener('change', (e) => {
        toggleLayer('buffer-layer', e.target.checked);
        toggleLayer('buffer-outline', e.target.checked);
    });

    document.getElementById('layer-heatmap')?.addEventListener('change', (e) => {
        toggleLayer('heatmap-layer', e.target.checked);
    });

    // Close results panel
    document.getElementById('close-results')?.addEventListener('click', () => {
        document.getElementById('results-panel').classList.add('hidden');
    });

    console.log('Event listeners setup complete');
}

/**
 * Toggle layer visibility
 */
function toggleLayer(layerId, visible) {
    if (!map.getLayer(layerId)) return;

    map.setLayoutProperty(
        layerId,
        'visibility',
        visible ? 'visible' : 'none'
    );
}

/**
 * Get map instance
 */
function getMap() {
    return map;
}

// Initialize map when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMap);
} else {
    initMap();
}
