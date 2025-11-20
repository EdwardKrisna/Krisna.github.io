// Utility functions for the WebGIS application

/**
 * Show/hide loading indicator
 */
function showLoading(show) {
    const loadingElement = document.getElementById('loading');
    if (loadingElement) {
        if (show) {
            loadingElement.classList.remove('hidden');
        } else {
            loadingElement.classList.add('hidden');
        }
    }
}

/**
 * Show notification message
 * @param {string} message - The message to display
 * @param {string} type - Type of notification: 'success', 'error', 'warning', 'info'
 */
function showNotification(message, type = 'info') {
    const colors = {
        success: 'bg-green-500',
        error: 'bg-red-500',
        warning: 'bg-yellow-500',
        info: 'bg-blue-500'
    };

    const icons = {
        success: '✓',
        error: '✕',
        warning: '⚠',
        info: 'ℹ'
    };

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `fixed top-20 right-4 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg z-50 flex items-center space-x-3 animate-slide-in`;
    notification.innerHTML = `
        <span class="text-xl">${icons[type]}</span>
        <span class="font-medium">${message}</span>
    `;

    // Add to document
    document.body.appendChild(notification);

    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.opacity = '0';
        notification.style.transition = 'opacity 0.3s ease-out';
        setTimeout(() => {
            notification.remove();
        }, 300);
    }, 3000);

    console.log(`[${type.toUpperCase()}] ${message}`);
}

/**
 * Format area value with appropriate units
 * @param {number} area - Area in square meters
 * @returns {string} Formatted area string
 */
function formatArea(area) {
    if (area < 10000) {
        return `${area.toFixed(2)} m²`;
    } else if (area < 1000000) {
        return `${(area / 10000).toFixed(2)} hectares`;
    } else {
        return `${(area / 1000000).toFixed(2)} km²`;
    }
}

/**
 * Format distance value with appropriate units
 * @param {number} distance - Distance in meters
 * @returns {string} Formatted distance string
 */
function formatDistance(distance) {
    if (distance < 1000) {
        return `${distance.toFixed(2)} m`;
    } else {
        return `${(distance / 1000).toFixed(2)} km`;
    }
}

/**
 * Format coordinates for display
 * @param {number} lng - Longitude
 * @param {number} lat - Latitude
 * @returns {string} Formatted coordinates string
 */
function formatCoordinates(lng, lat) {
    const lngDir = lng >= 0 ? 'E' : 'W';
    const latDir = lat >= 0 ? 'N' : 'S';
    return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

/**
 * Debounce function to limit function call frequency
 * @param {Function} func - Function to debounce
 * @param {number} wait - Wait time in milliseconds
 * @returns {Function} Debounced function
 */
function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Download data as GeoJSON file
 * @param {Object} data - GeoJSON data to download
 * @param {string} filename - Name of the file
 */
function downloadGeoJSON(data, filename = 'data.geojson') {
    const dataStr = JSON.stringify(data, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);

    showNotification(`Downloaded ${filename}`, 'success');
}

/**
 * Generate a random color in hex format
 * @returns {string} Hex color code
 */
function randomColor() {
    return '#' + Math.floor(Math.random() * 16777215).toString(16).padStart(6, '0');
}

/**
 * Check if point is within bounds
 * @param {Array} point - [lng, lat]
 * @param {Array} bounds - [[minLng, minLat], [maxLng, maxLat]]
 * @returns {boolean}
 */
function isPointInBounds(point, bounds) {
    const [lng, lat] = point;
    const [[minLng, minLat], [maxLng, maxLat]] = bounds;
    return lng >= minLng && lng <= maxLng && lat >= minLat && lat <= maxLat;
}

/**
 * Calculate bounds from a set of coordinates
 * @param {Array} coordinates - Array of [lng, lat] pairs
 * @returns {Array} Bounds [[minLng, minLat], [maxLng, maxLat]]
 */
function calculateBounds(coordinates) {
    let minLng = Infinity, minLat = Infinity;
    let maxLng = -Infinity, maxLat = -Infinity;

    coordinates.forEach(([lng, lat]) => {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
    });

    return [[minLng, minLat], [maxLng, maxLat]];
}

/**
 * Validate GeoJSON data
 * @param {Object} data - GeoJSON object to validate
 * @returns {boolean} True if valid GeoJSON
 */
function validateGeoJSON(data) {
    if (!data || typeof data !== 'object') {
        return false;
    }

    if (data.type === 'FeatureCollection') {
        return Array.isArray(data.features);
    } else if (data.type === 'Feature') {
        return data.geometry && data.geometry.type && data.geometry.coordinates;
    } else if (['Point', 'LineString', 'Polygon', 'MultiPoint', 'MultiLineString', 'MultiPolygon'].includes(data.type)) {
        return Array.isArray(data.coordinates);
    }

    return false;
}

/**
 * Convert degrees to radians
 * @param {number} degrees
 * @returns {number} Radians
 */
function degreesToRadians(degrees) {
    return degrees * (Math.PI / 180);
}

/**
 * Convert radians to degrees
 * @param {number} radians
 * @returns {number} Degrees
 */
function radiansToDegrees(radians) {
    return radians * (180 / Math.PI);
}

/**
 * Get feature count from a source
 * @param {string} sourceId - Map source ID
 * @returns {number} Number of features
 */
function getFeatureCount(sourceId) {
    const source = map.getSource(sourceId);
    if (!source || !source._data) return 0;

    if (source._data.type === 'FeatureCollection') {
        return source._data.features.length;
    } else if (source._data.type === 'Feature') {
        return 1;
    }

    return 0;
}

/**
 * Copy text to clipboard
 * @param {string} text - Text to copy
 */
function copyToClipboard(text) {
    navigator.clipboard.writeText(text)
        .then(() => {
            showNotification('Copied to clipboard', 'success');
        })
        .catch(err => {
            console.error('Failed to copy:', err);
            showNotification('Failed to copy to clipboard', 'error');
        });
}

/**
 * Format number with thousand separators
 * @param {number} num - Number to format
 * @returns {string} Formatted number
 */
function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/**
 * Get current timestamp
 * @returns {string} ISO timestamp
 */
function getTimestamp() {
    return new Date().toISOString();
}

/**
 * Log debug information
 * @param {string} message - Debug message
 * @param {any} data - Additional data to log
 */
function debug(message, data = null) {
    if (console && console.log) {
        if (data) {
            console.log(`[DEBUG] ${message}`, data);
        } else {
            console.log(`[DEBUG] ${message}`);
        }
    }
}

// Export functions for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        showLoading,
        showNotification,
        formatArea,
        formatDistance,
        formatCoordinates,
        debounce,
        downloadGeoJSON,
        randomColor,
        isPointInBounds,
        calculateBounds,
        validateGeoJSON,
        degreesToRadians,
        radiansToDegrees,
        getFeatureCount,
        copyToClipboard,
        formatNumber,
        getTimestamp,
        debug
    };
}
