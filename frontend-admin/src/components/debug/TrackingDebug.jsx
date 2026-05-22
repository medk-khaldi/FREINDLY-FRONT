import { useState, useEffect } from 'react';
import { trackingService } from '../../services/trackingService';
import { getCurrentUser } from '../../services/authService';

export default function TrackingDebug() {
    const [debugInfo, setDebugInfo] = useState({
        user: null,
        apiResponse: null,
        error: null,
        loading: false
    });

    useEffect(() => {
        // Check current user
        const user = getCurrentUser();
        setDebugInfo(prev => ({ ...prev, user }));
    }, []);

    const testAPI = async () => {
        setDebugInfo(prev => ({ ...prev, loading: true, error: null, apiResponse: null }));
        
        try {
            console.log('🧪 [DEBUG] Testing tracking API...');
            const response = await trackingService.getActivePositions();
            console.log('✅ [DEBUG] API Response:', response);
            
            setDebugInfo(prev => ({ 
                ...prev, 
                apiResponse: response,
                loading: false 
            }));
        } catch (error) {
            console.error('❌ [DEBUG] API Error:', error);
            setDebugInfo(prev => ({ 
                ...prev, 
                error: error.message,
                loading: false 
            }));
        }
    };

    return (
        <div className="bg-white rounded-lg shadow p-6 m-4">
            <h2 className="text-xl font-bold mb-4">🔍 Tracking API Debug</h2>
            
            {/* User Info */}
            <div className="mb-4 p-3 bg-gray-50 rounded">
                <h3 className="font-semibold">👤 Current User:</h3>
                <pre className="text-sm">{JSON.stringify(debugInfo.user, null, 2)}</pre>
            </div>

            {/* Test Button */}
            <button 
                onClick={testAPI}
                disabled={debugInfo.loading}
                className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:bg-gray-400"
            >
                {debugInfo.loading ? 'Testing...' : 'Test API Call'}
            </button>

            {/* API Response */}
            {debugInfo.apiResponse && (
                <div className="mt-4 p-3 bg-green-50 rounded">
                    <h3 className="font-semibold text-green-800">✅ API Response:</h3>
                    <pre className="text-sm text-green-700">{JSON.stringify(debugInfo.apiResponse, null, 2)}</pre>
                </div>
            )}

            {/* Error */}
            {debugInfo.error && (
                <div className="mt-4 p-3 bg-red-50 rounded">
                    <h3 className="font-semibold text-red-800">❌ Error:</h3>
                    <p className="text-red-700">{debugInfo.error}</p>
                </div>
            )}
        </div>
    );
}