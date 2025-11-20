// Configuration file for WebGIS application
// Using free tile services - No API key required!

const CONFIG = {
    // Tile Service Options (No API key needed)
    // Options: 'openstreetmap', 'carto-light', 'carto-dark', 'opentopomap'
    TILE_SERVICE: 'openstreetmap',

    // Default Map Settings
    MAP_CENTER: [107.6191, -6.9175], // [longitude, latitude] - Bandung, Indonesia
    MAP_ZOOM: 12,
    MAP_PITCH: 0,
    MAP_BEARING: 0,

    // Layer Colors
    COLORS: {
        point: '#3B82F6',        // blue-500
        pointHover: '#1D4ED8',   // blue-700
        buffer: '#10B981',       // green-500
        bufferStroke: '#059669', // green-600
        heatmap: [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(33,102,172,0)',
            0.2, 'rgb(103,169,207)',
            0.4, 'rgb(209,229,240)',
            0.6, 'rgb(253,219,199)',
            0.8, 'rgb(239,138,98)',
            1, 'rgb(178,24,43)'
        ]
    },

    // Analysis Settings
    BUFFER: {
        defaultDistance: 1,      // kilometers
        units: 'kilometers',
        steps: 64                // polygon smoothness
    },

    HEATMAP: {
        defaultIntensity: 1,
        defaultRadius: 20,
        maxZoom: 18
    },

    // Data Sources
    DATA_SOURCES: {
        samplePoints: 'pasar_bandung.geojson'
    },

    // Free Tile Service URLs
    TILE_SOURCES: {
        openstreetmap: {
            type: 'raster',
            tiles: [
                'https://a.tile.openstreetmap.org/{z}/{x}/{y}.png',
                'https://b.tile.openstreetmap.org/{z}/{x}/{y}.png',
                'https://c.tile.openstreetmap.org/{z}/{x}/{y}.png'
            ],
            tileSize: 256,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        },
        'carto-light': {
            type: 'raster',
            tiles: ['https://a.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>'
        },
        'carto-dark': {
            type: 'raster',
            tiles: ['https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png'],
            tileSize: 256,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>'
        },
        opentopomap: {
            type: 'raster',
            tiles: ['https://a.tile.opentopomap.org/{z}/{x}/{y}.png'],
            tileSize: 256,
            maxzoom: 17,
            attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="http://viewfinderpanoramas.org">SRTM</a> © <a href="https://opentopomap.org">OpenTopoMap</a>'
        }
    }
};
