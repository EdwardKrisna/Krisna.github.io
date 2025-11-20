// Layer management and visualization

/**
 * Add points layer to the map
 */
function addPointsLayer() {
    if (!map.getSource('sample-points')) {
        console.warn('Source "sample-points" not found');
        return;
    }

    // Add circle layer for points
    map.addLayer({
        id: 'points-layer',
        type: 'circle',
        source: 'sample-points',
        paint: {
            'circle-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                10, 4,
                15, 8,
                20, 12
            ],
            'circle-color': CONFIG.COLORS.point,
            'circle-opacity': 0.8,
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff'
        }
    });

    // Add labels layer
    map.addLayer({
        id: 'points-labels',
        type: 'symbol',
        source: 'sample-points',
        layout: {
            'text-field': ['get', 'NAMA'],
            'text-font': ['Open Sans Regular'],
            'text-size': 12,
            'text-offset': [0, 1.5],
            'text-anchor': 'top'
        },
        paint: {
            'text-color': '#1F2937',
            'text-halo-color': '#ffffff',
            'text-halo-width': 2
        }
    });

    // Add hover effect
    map.on('mouseenter', 'points-layer', () => {
        map.getCanvas().style.cursor = 'pointer';
    });

    map.on('mouseleave', 'points-layer', () => {
        map.getCanvas().style.cursor = '';
    });

    // Add click handler for points
    map.on('click', 'points-layer', (e) => {
        // Don't show popup if routing mode is active
        if (typeof isRoutingMode !== 'undefined' && isRoutingMode) {
            return;
        }

        const coordinates = e.features[0].geometry.coordinates.slice();
        const properties = e.features[0].properties;

        // Create popup content
        let popupContent = '<div class="p-2">';
        popupContent += `<h3 class="font-bold text-sm mb-2">${properties.NAMA || 'Market'}</h3>`;
        popupContent += '<div class="text-xs space-y-1">';

        // Add important properties
        if (properties.TIPE_3) popupContent += `<div><span class="font-semibold">Type:</span> ${properties.TIPE_3}</div>`;
        if (properties.ALAMAT) popupContent += `<div><span class="font-semibold">Address:</span> ${properties.ALAMAT}</div>`;
        if (properties.STATUS) popupContent += `<div><span class="font-semibold">Status:</span> ${properties.STATUS}</div>`;
        if (properties.KECAMATAN) popupContent += `<div><span class="font-semibold">District:</span> ${properties.KECAMATAN}</div>`;

        popupContent += `<div class="mt-2 pt-2 border-t"><span class="font-semibold">Coordinates:</span> ${coordinates[0].toFixed(4)}, ${coordinates[1].toFixed(4)}</div>`;
        popupContent += '</div></div>';

        // Show popup
        new maplibregl.Popup()
            .setLngLat(coordinates)
            .setHTML(popupContent)
            .addTo(map);
    });

    console.log('Points layer added');
}

/**
 * Add buffer layer to the map
 */
function addBufferLayer(bufferData) {
    // Remove existing buffer layers
    removeBufferLayer();

    // Add buffer source
    map.addSource('buffer-data', {
        type: 'geojson',
        data: bufferData
    });

    // Add fill layer
    map.addLayer({
        id: 'buffer-layer',
        type: 'fill',
        source: 'buffer-data',
        paint: {
            'fill-color': CONFIG.COLORS.buffer,
            'fill-opacity': 0.3
        }
    });

    // Add outline layer
    map.addLayer({
        id: 'buffer-outline',
        type: 'line',
        source: 'buffer-data',
        paint: {
            'line-color': CONFIG.COLORS.bufferStroke,
            'line-width': 2
        }
    });

    // Enable buffer layer checkbox
    const bufferCheckbox = document.getElementById('layer-buffer');
    if (bufferCheckbox) {
        bufferCheckbox.checked = true;
    }

    console.log('Buffer layer added');
}

/**
 * Remove buffer layer from the map
 */
function removeBufferLayer() {
    if (map.getLayer('buffer-layer')) {
        map.removeLayer('buffer-layer');
    }
    if (map.getLayer('buffer-outline')) {
        map.removeLayer('buffer-outline');
    }
    if (map.getSource('buffer-data')) {
        map.removeSource('buffer-data');
    }

    // Uncheck buffer layer checkbox
    const bufferCheckbox = document.getElementById('layer-buffer');
    if (bufferCheckbox) {
        bufferCheckbox.checked = false;
    }
}

/**
 * Add heatmap layer to the map
 */
function addHeatmapLayer() {
    console.log('=== addHeatmapLayer called ===');
    console.log('Map object:', map);
    console.log('Checking for sample-points source...');

    const source = map.getSource('sample-points');
    console.log('Source:', source);

    if (!source) {
        console.error('sample-points source not found!');
        showNotification('No data available for heatmap', 'warning');
        return;
    }

    console.log('Source data:', source._data);
    console.log('Feature count:', source._data?.features?.length);

    // Remove existing heatmap layer
    if (map.getLayer('heatmap-layer')) {
        console.log('Removing existing heatmap layer');
        map.removeLayer('heatmap-layer');
    }

    const intensity = parseFloat(document.getElementById('heatmap-intensity')?.value || CONFIG.HEATMAP.defaultIntensity);
    console.log('Heatmap intensity:', intensity);

    // Add heatmap layer BEFORE points layer so it appears underneath
    map.addLayer({
        id: 'heatmap-layer',
        type: 'heatmap',
        source: 'sample-points',
        maxzoom: 22,
        paint: {
            // Heatmap weight - higher values make hotter spots
            'heatmap-weight': 1,

            // Heatmap intensity - multiplier for heat
            'heatmap-intensity': [
                'interpolate',
                ['linear'],
                ['zoom'],
                0, 1,
                22, 3
            ],

            // Heatmap color gradient
            'heatmap-color': [
                'interpolate',
                ['linear'],
                ['heatmap-density'],
                0, 'rgba(33,102,172,0)',
                0.2, 'rgb(103,169,207)',
                0.4, 'rgb(209,229,240)',
                0.6, 'rgb(253,219,199)',
                0.8, 'rgb(239,138,98)',
                1, 'rgb(178,24,43)'
            ],

            // Radius of influence of each point
            'heatmap-radius': [
                'interpolate',
                ['linear'],
                ['zoom'],
                0, 3,
                10, 30,
                22, 80
            ],

            // Opacity of the heatmap layer
            'heatmap-opacity': 0.85
        }
    }, 'points-layer'); // Add before points layer

    console.log('Heatmap layer added to map');
    console.log('Heatmap layer exists:', map.getLayer('heatmap-layer'));

    // Enable heatmap layer checkbox
    const heatmapCheckbox = document.getElementById('layer-heatmap');
    if (heatmapCheckbox) {
        heatmapCheckbox.checked = true;
    }

    showNotification('Heatmap layer added - zoom in/out to see it better', 'success');
}

/**
 * Remove heatmap layer from the map
 */
function removeHeatmapLayer() {
    if (map.getLayer('heatmap-layer')) {
        map.removeLayer('heatmap-layer');
    }

    // Uncheck heatmap layer checkbox
    const heatmapCheckbox = document.getElementById('layer-heatmap');
    if (heatmapCheckbox) {
        heatmapCheckbox.checked = false;
    }
}

/**
 * Update heatmap intensity
 */
function updateHeatmapIntensity(intensity) {
    if (!map.getLayer('heatmap-layer')) {
        console.log('No heatmap layer to update');
        return;
    }

    // Update intensity with zoom interpolation
    map.setPaintProperty('heatmap-layer', 'heatmap-intensity', [
        'interpolate',
        ['linear'],
        ['zoom'],
        0, intensity,
        22, intensity * 3
    ]);
    console.log('Heatmap intensity updated to:', intensity);

    // Show notification
    showNotification(`Heatmap intensity: ${intensity.toFixed(1)}`, 'info');
}

/**
 * Add measurement line to the map
 */
function addMeasurementLine(coordinates) {
    // Remove existing measurement layer
    removeMeasurementLine();

    const lineData = {
        type: 'Feature',
        geometry: {
            type: 'LineString',
            coordinates: coordinates
        }
    };

    // Add measurement source
    map.addSource('measurement-line', {
        type: 'geojson',
        data: lineData
    });

    // Add line layer
    map.addLayer({
        id: 'measurement-line-layer',
        type: 'line',
        source: 'measurement-line',
        paint: {
            'line-color': '#EF4444',
            'line-width': 3,
            'line-dasharray': [2, 2]
        }
    });

    // Add points for measurement
    map.addLayer({
        id: 'measurement-points-layer',
        type: 'circle',
        source: 'measurement-line',
        paint: {
            'circle-radius': 5,
            'circle-color': '#EF4444',
            'circle-stroke-width': 2,
            'circle-stroke-color': '#ffffff'
        }
    });
}

/**
 * Remove measurement line from the map
 */
function removeMeasurementLine() {
    if (map.getLayer('measurement-line-layer')) {
        map.removeLayer('measurement-line-layer');
    }
    if (map.getLayer('measurement-points-layer')) {
        map.removeLayer('measurement-points-layer');
    }
    if (map.getSource('measurement-line')) {
        map.removeSource('measurement-line');
    }
}

/**
 * Clear all analysis layers
 */
function clearAllLayers() {
    removeBufferLayer();
    removeHeatmapLayer();
    removeMeasurementLine();

    // Remove route if it exists
    if (typeof removeRoute === 'function') {
        removeRoute();
    }

    // Disable routing mode
    if (typeof isRoutingMode !== 'undefined' && isRoutingMode) {
        toggleRoutingMode();
    }

    showNotification('All analysis layers cleared', 'info');
    console.log('All analysis layers cleared');
}
