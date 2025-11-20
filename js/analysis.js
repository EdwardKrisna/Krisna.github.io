// Spatial analysis functions using Turf.js

let measurementPoints = [];
let isMeasuring = false;
let isRoutingMode = false;
let selectedMarket = null;

/**
 * Perform buffer analysis on all points
 */
function performBufferAnalysis() {
    const source = map.getSource('sample-points');
    if (!source || !source._data) {
        showNotification('No data available for buffer analysis', 'warning');
        return;
    }

    const distance = parseFloat(document.getElementById('buffer-distance')?.value || CONFIG.BUFFER.defaultDistance);

    if (distance <= 0) {
        showNotification('Please enter a valid distance', 'warning');
        return;
    }

    showLoading(true);

    try {
        const data = source._data;
        const buffers = [];

        // Create buffer for each point
        data.features.forEach(feature => {
            if (feature.geometry.type === 'Point') {
                const buffered = turf.buffer(feature, distance, {
                    units: CONFIG.BUFFER.units,
                    steps: CONFIG.BUFFER.steps
                });

                if (buffered) {
                    buffered.properties = {
                        ...feature.properties,
                        bufferDistance: distance,
                        bufferUnits: CONFIG.BUFFER.units
                    };
                    buffers.push(buffered);
                }
            }
        });

        if (buffers.length === 0) {
            showNotification('No buffers created', 'warning');
            showLoading(false);
            return;
        }

        // Combine all buffers into a FeatureCollection
        const bufferCollection = turf.featureCollection(buffers);

        // Add buffer layer to map
        addBufferLayer(bufferCollection);

        // Calculate and display results
        displayBufferResults(bufferCollection, distance);

        showNotification(`Buffer analysis complete: ${buffers.length} buffers created`, 'success');

    } catch (error) {
        console.error('Buffer analysis error:', error);
        showNotification('Error performing buffer analysis', 'error');
    } finally {
        showLoading(false);
    }
}

/**
 * Display buffer analysis results
 */
function displayBufferResults(bufferCollection, distance) {
    const resultsPanel = document.getElementById('results-panel');
    const resultsContent = document.getElementById('results-content');

    let html = `
        <div class="bg-blue-50 p-3 rounded mb-2">
            <h4 class="font-semibold text-sm text-blue-900">Buffer Analysis</h4>
            <div class="text-xs text-blue-700 mt-1">
                <div>Distance: ${distance} ${CONFIG.BUFFER.units}</div>
                <div>Buffers created: ${bufferCollection.features.length}</div>
            </div>
        </div>
    `;

    // Calculate total area
    let totalArea = 0;
    bufferCollection.features.forEach(feature => {
        const area = turf.area(feature);
        totalArea += area;
    });

    html += `
        <div class="bg-gray-50 p-3 rounded">
            <h5 class="font-semibold text-xs text-gray-700 mb-2">Statistics</h5>
            <div class="text-xs text-gray-600 space-y-1">
                <div>Total Area: ${formatArea(totalArea)}</div>
                <div>Average Area: ${formatArea(totalArea / bufferCollection.features.length)}</div>
            </div>
        </div>
    `;

    resultsContent.innerHTML = html;
    resultsPanel.classList.remove('hidden');
}

/**
 * Create and show heatmap
 */
function createHeatmap() {
    console.log('=== createHeatmap called ===');
    const heatmapLayer = map.getLayer('heatmap-layer');
    console.log('Heatmap layer exists:', !!heatmapLayer);

    if (heatmapLayer) {
        // If already exists, just make it visible
        console.log('Heatmap already exists, making it visible...');
        map.setLayoutProperty('heatmap-layer', 'visibility', 'visible');

        // Update checkbox
        const heatmapCheckbox = document.getElementById('layer-heatmap');
        if (heatmapCheckbox) {
            heatmapCheckbox.checked = true;
        }

        showNotification('Heatmap is now visible', 'success');
    } else {
        console.log('Creating new heatmap...');
        addHeatmapLayer();
    }
}

/**
 * Start/stop distance measurement
 */
function toggleMeasurement() {
    if (isMeasuring) {
        stopMeasurement();
    } else {
        startMeasurement();
    }
}

/**
 * Start measurement mode
 */
function startMeasurement() {
    isMeasuring = true;
    measurementPoints = [];

    const btn = document.getElementById('btn-measure');
    if (btn) {
        btn.textContent = 'Stop Measuring';
        btn.classList.remove('bg-purple-500', 'hover:bg-purple-600');
        btn.classList.add('bg-red-500', 'hover:bg-red-600');
    }

    map.getCanvas().style.cursor = 'crosshair';

    showNotification('Click on the map to measure distance', 'info');

    // Add click handler for measurement
    map.on('click', measurementClickHandler);
}

/**
 * Stop measurement mode
 */
function stopMeasurement() {
    isMeasuring = false;

    const btn = document.getElementById('btn-measure');
    if (btn) {
        btn.textContent = 'Measure Distance';
        btn.classList.remove('bg-red-500', 'hover:bg-red-600');
        btn.classList.add('bg-purple-500', 'hover:bg-purple-600');
    }

    map.getCanvas().style.cursor = '';

    // Remove click handler
    map.off('click', measurementClickHandler);

    if (measurementPoints.length >= 2) {
        showNotification('Measurement complete', 'success');
    }
}

/**
 * Handle measurement clicks
 */
function measurementClickHandler(e) {
    if (!isMeasuring) return;

    const coords = [e.lngLat.lng, e.lngLat.lat];
    measurementPoints.push(coords);

    if (measurementPoints.length >= 2) {
        // Calculate distance
        const line = turf.lineString(measurementPoints);
        const length = turf.length(line, { units: 'kilometers' });

        // Add measurement line to map
        addMeasurementLine(measurementPoints);

        // Display result
        displayMeasurementResult(length, measurementPoints);

        // Reset for new measurement
        measurementPoints = [];
    }
}

/**
 * Display measurement results
 */
function displayMeasurementResult(distance, points) {
    const resultsPanel = document.getElementById('results-panel');
    const resultsContent = document.getElementById('results-content');

    let html = `
        <div class="bg-purple-50 p-3 rounded">
            <h4 class="font-semibold text-sm text-purple-900">Distance Measurement</h4>
            <div class="text-xs text-purple-700 mt-2 space-y-1">
                <div><strong>Distance:</strong> ${distance.toFixed(2)} km</div>
                <div><strong>Distance:</strong> ${(distance * 1000).toFixed(0)} meters</div>
                <div><strong>Distance:</strong> ${(distance * 0.621371).toFixed(2)} miles</div>
            </div>
            <div class="mt-2 pt-2 border-t text-xs text-gray-600">
                <div><strong>Start:</strong> ${points[0][0].toFixed(4)}, ${points[0][1].toFixed(4)}</div>
                <div><strong>End:</strong> ${points[1][0].toFixed(4)}, ${points[1][1].toFixed(4)}</div>
            </div>
        </div>
    `;

    resultsContent.innerHTML = html;
    resultsPanel.classList.remove('hidden');
}

/**
 * Calculate point density/clustering
 */
function analyzePointDensity() {
    const source = map.getSource('sample-points');
    if (!source || !source._data) {
        showNotification('No data available for density analysis', 'warning');
        return;
    }

    const data = source._data;
    const points = data.features.filter(f => f.geometry.type === 'Point');

    if (points.length < 2) {
        showNotification('Need at least 2 points for density analysis', 'warning');
        return;
    }

    // Calculate center of all points
    const center = turf.center(turf.featureCollection(points));

    // Calculate average distance between points
    let totalDistance = 0;
    let count = 0;

    for (let i = 0; i < points.length; i++) {
        for (let j = i + 1; j < points.length; j++) {
            const distance = turf.distance(points[i], points[j], { units: 'kilometers' });
            totalDistance += distance;
            count++;
        }
    }

    const avgDistance = totalDistance / count;

    // Display results
    const resultsPanel = document.getElementById('results-panel');
    const resultsContent = document.getElementById('results-content');

    const html = `
        <div class="bg-green-50 p-3 rounded">
            <h4 class="font-semibold text-sm text-green-900">Point Density Analysis</h4>
            <div class="text-xs text-green-700 mt-2 space-y-1">
                <div><strong>Total Points:</strong> ${points.length}</div>
                <div><strong>Average Distance:</strong> ${avgDistance.toFixed(2)} km</div>
                <div><strong>Center Point:</strong> ${center.geometry.coordinates[0].toFixed(4)}, ${center.geometry.coordinates[1].toFixed(4)}</div>
            </div>
        </div>
    `;

    resultsContent.innerHTML = html;
    resultsPanel.classList.remove('hidden');

    showNotification('Density analysis complete', 'success');
}

// Setup analysis event listeners
document.addEventListener('DOMContentLoaded', () => {
    // Buffer analysis button
    document.getElementById('btn-buffer')?.addEventListener('click', performBufferAnalysis);

    // Heatmap button
    document.getElementById('btn-heatmap')?.addEventListener('click', createHeatmap);

    // Heatmap intensity slider
    document.getElementById('heatmap-intensity')?.addEventListener('input', (e) => {
        const intensity = parseFloat(e.target.value);
        updateHeatmapIntensity(intensity);
    });

    // Measurement button
    document.getElementById('btn-measure')?.addEventListener('click', toggleMeasurement);

    // Clear all button
    document.getElementById('btn-clear')?.addEventListener('click', () => {
        clearAllLayers();
        document.getElementById('results-panel').classList.add('hidden');
    });

    console.log('Analysis event listeners initialized');
});

/**
 * Find nearest market to a given point
 */
function findNearestMarket(fromPoint) {
    const source = map.getSource('sample-points');
    if (!source || !source._data) return null;

    const features = source._data.features;
    let nearestMarket = null;
    let minDistance = Infinity;

    features.forEach(feature => {
        if (feature.geometry.type === 'Point') {
            const distance = turf.distance(
                turf.point(fromPoint),
                turf.point(feature.geometry.coordinates),
                { units: 'kilometers' }
            );

            if (distance > 0 && distance < minDistance) {
                minDistance = distance;
                nearestMarket = feature;
            }
        }
    });

    return { market: nearestMarket, distance: minDistance };
}

/**
 * Get route from OSRM API
 */
async function getRoute(start, end) {
    const url = `https://router.project-osrm.org/route/v1/driving/${start[0]},${start[1]};${end[0]},${end[1]}?overview=full&geometries=geojson&steps=true`;

    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error('Failed to fetch route');
        }
        const data = await response.json();

        if (data.code !== 'Ok') {
            throw new Error('Route not found');
        }

        return data.routes[0];
    } catch (error) {
        console.error('OSRM routing error:', error);
        throw error;
    }
}

/**
 * Display route on map
 */
function displayRoute(routeGeometry, startPoint, endPoint, routeInfo) {
    // Remove existing route
    removeRoute();

    // Add route source
    map.addSource('route', {
        type: 'geojson',
        data: {
            type: 'Feature',
            geometry: routeGeometry
        }
    });

    // Add route line layer
    map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        paint: {
            'line-color': '#3B82F6',
            'line-width': 5,
            'line-opacity': 0.8
        }
    });

    // Add route casing (outline)
    map.addLayer({
        id: 'route-casing',
        type: 'line',
        source: 'route',
        paint: {
            'line-color': '#1E40AF',
            'line-width': 7,
            'line-opacity': 0.6
        }
    }, 'route-line');

    // Add start marker
    map.addSource('route-start', {
        type: 'geojson',
        data: {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: startPoint }
        }
    });

    map.addLayer({
        id: 'route-start-marker',
        type: 'circle',
        source: 'route-start',
        paint: {
            'circle-radius': 8,
            'circle-color': '#10B981',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#ffffff'
        }
    });

    // Add end marker
    map.addSource('route-end', {
        type: 'geojson',
        data: {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: endPoint }
        }
    });

    map.addLayer({
        id: 'route-end-marker',
        type: 'circle',
        source: 'route-end',
        paint: {
            'circle-radius': 8,
            'circle-color': '#EF4444',
            'circle-stroke-width': 3,
            'circle-stroke-color': '#ffffff'
        }
    });

    // Fit map to route bounds
    const bounds = new maplibregl.LngLatBounds();
    routeGeometry.coordinates.forEach(coord => bounds.extend(coord));
    map.fitBounds(bounds, { padding: 50 });

    // Show route info
    displayRouteInfo(routeInfo);
}

/**
 * Remove route from map
 */
function removeRoute() {
    const layers = ['route-line', 'route-casing', 'route-start-marker', 'route-end-marker'];
    const sources = ['route', 'route-start', 'route-end'];

    layers.forEach(layerId => {
        if (map.getLayer(layerId)) {
            map.removeLayer(layerId);
        }
    });

    sources.forEach(sourceId => {
        if (map.getSource(sourceId)) {
            map.removeSource(sourceId);
        }
    });
}

/**
 * Display route information
 */
function displayRouteInfo(routeInfo) {
    const resultsPanel = document.getElementById('results-panel');
    const resultsContent = document.getElementById('results-content');

    const distance = (routeInfo.distance / 1000).toFixed(2);
    const duration = Math.round(routeInfo.duration / 60);

    let html = `
        <div class="bg-blue-50 p-3 rounded">
            <h4 class="font-semibold text-sm text-blue-900">Route to Nearest Market</h4>
            ${routeInfo.marketName ? `<div class="text-sm font-medium text-blue-800 mt-1">${routeInfo.marketName}</div>` : ''}
            <div class="text-xs text-blue-700 mt-2 space-y-1">
                <div><strong>Distance:</strong> ${distance} km</div>
                <div><strong>Duration:</strong> ${duration} minutes</div>
                <div class="text-xs text-gray-500 mt-2">Powered by OSRM</div>
            </div>
        </div>
    `;

    resultsContent.innerHTML = html;
    resultsPanel.classList.remove('hidden');
}


/**
 * Toggle routing mode
 */
function toggleRoutingMode() {
    isRoutingMode = !isRoutingMode;
    const btn = document.getElementById('route-btn');

    if (isRoutingMode) {
        showNotification('Routing mode enabled. Click anywhere on the map to find route to nearest market.', 'info');
        map.getCanvas().style.cursor = 'crosshair';

        // Add map click handler for routing
        map.on('click', handleMapClickForRouting);

        // Highlight button
        if (btn) {
            btn.classList.add('bg-purple-100');
            btn.classList.remove('hover:bg-gray-100');
        }
    } else {
        showNotification('Routing mode disabled', 'info');
        map.getCanvas().style.cursor = '';
        removeRoute();

        // Remove map click handler
        map.off('click', handleMapClickForRouting);

        // Remove highlight from button
        if (btn) {
            btn.classList.remove('bg-purple-100');
            btn.classList.add('hover:bg-gray-100');
        }
    }
}

/**
 * Handle map click for routing (click anywhere to route to nearest market)
 */
async function handleMapClickForRouting(e) {
    // Get click coordinates
    const clickCoords = [e.lngLat.lng, e.lngLat.lat];

    showLoading(true);

    try {
        // Find nearest market
        const result = findNearestMarket(clickCoords);

        if (!result || !result.market) {
            showNotification('No nearby market found', 'warning');
            showLoading(false);
            return;
        }

        const nearestMarket = result.market;
        const nearestCoords = nearestMarket.geometry.coordinates;

        showNotification(`Finding route to ${nearestMarket.properties.NAMA}...`, 'info');

        // Get route from OSRM
        const route = await getRoute(clickCoords, nearestCoords);

        // Display route on map
        displayRoute(
            route.geometry,
            clickCoords,
            nearestCoords,
            {
                distance: route.distance,
                duration: route.duration,
                marketName: nearestMarket.properties.NAMA
            }
        );

        showNotification(`Route to ${nearestMarket.properties.NAMA}: ${(route.distance / 1000).toFixed(2)} km, ${Math.round(route.duration / 60)} min`, 'success');

    } catch (error) {
        console.error('Routing error:', error);
        showNotification('Failed to calculate route. Please try again.', 'error');
    } finally {
        showLoading(false);
    }
}
