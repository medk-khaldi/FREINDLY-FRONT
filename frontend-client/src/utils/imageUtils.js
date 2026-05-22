/**
 * Helper to get the full URL of a profile image or product image
 * @param {string} path - The relative path or URL of the image
 * @returns {string|null} - The full URL or null if no path
 */
export const getImageUrl = (path) => {
    if (!path) return null;
    
    // Normalize backslashes to forward slashes
    const normalizedPath = typeof path === 'string' ? path.replace(/\\/g, '/') : String(path);
    
    // If it's already a full URL (external storage), return as is
    if (normalizedPath.startsWith('http') || normalizedPath.startsWith('data:')) return normalizedPath;
    
    // Get the base API URL from environment variables
    const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    
    // Clean API URL (remove trailing slash)
    const cleanApi = apiUrl.endsWith('/') ? apiUrl.slice(0, -1) : apiUrl;
    
    // Ensure the path part includes /uploads if it's a relative path to our backend
    const cleanPath = normalizedPath.startsWith('/') ? normalizedPath : '/' + normalizedPath;
    
    // Check if the path already contains /uploads/ or /api/uploads/ to avoid double-prefixing
    if (cleanPath.includes('/uploads/')) {
        if (cleanPath.startsWith('/api/')) {
            const host = cleanApi.endsWith('/api') ? cleanApi.slice(0, -4) : cleanApi;
            return `${host}${cleanPath}`;
        }
        return `${cleanApi}${cleanPath}`;
    }

    return `${cleanApi}/uploads${cleanPath}`;
};


