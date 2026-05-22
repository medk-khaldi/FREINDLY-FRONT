import { ExclamationTriangleIcon, CheckCircleIcon, XCircleIcon } from '@heroicons/react/24/outline';

export default function GPSAlert({ type, title, message, onDismiss }) {
    const alertStyles = {
        warning: {
            bg: 'bg-yellow-50',
            border: 'border-yellow-200',
            icon: ExclamationTriangleIcon,
            iconColor: 'text-yellow-600',
            titleColor: 'text-yellow-800',
            messageColor: 'text-yellow-700'
        },
        error: {
            bg: 'bg-red-50',
            border: 'border-red-200',
            icon: XCircleIcon,
            iconColor: 'text-red-600',
            titleColor: 'text-red-800',
            messageColor: 'text-red-700'
        },
        success: {
            bg: 'bg-green-50',
            border: 'border-green-200',
            icon: CheckCircleIcon,
            iconColor: 'text-green-600',
            titleColor: 'text-green-800',
            messageColor: 'text-green-700'
        }
    };

    const style = alertStyles[type] || alertStyles.warning;
    const IconComponent = style.icon;

    return (
        <div className={`${style.bg} ${style.border} border rounded-2xl p-6 animate-fade-in`}>
            <div className="flex items-start space-x-3">
                <IconComponent className={`w-6 h-6 ${style.iconColor} flex-shrink-0 mt-0.5`} />
                <div className="flex-1">
                    <h4 className={`font-medium ${style.titleColor} mb-1`}>{title}</h4>
                    <p className={`text-sm ${style.messageColor}`}>{message}</p>
                </div>
                {onDismiss && (
                    <button
                        onClick={onDismiss}
                        className={`${style.iconColor} hover:opacity-70 transition-opacity`}
                    >
                        <XCircleIcon className="w-5 h-5" />
                    </button>
                )}
            </div>
        </div>
    );
}