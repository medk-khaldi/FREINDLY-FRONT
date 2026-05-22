import React from 'react';
import Modal from './Modal';
import { 
    ExclamationTriangleIcon, 
    PlayIcon, 
    CheckCircleIcon, 
    QuestionMarkCircleIcon, 
    TrashIcon 
} from '@heroicons/react/24/outline';

export default function ConfirmModal({
    isOpen,
    onClose,
    onConfirm,
    title,
    message,
    confirmText = "Confirmer",
    cancelText = "Annuler",
    confirmColor = "bg-blue-600 hover:bg-blue-700 shadow-blue-600/20",
    icon = "question",
    isLoading = false
}) {
    const iconBg = {
        play: 'bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-400 shadow-blue-500/20',
        check: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-400 shadow-emerald-500/20',
        warning: 'bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-400 shadow-amber-500/20',
        trash: 'bg-red-100 text-red-600 dark:bg-red-900/50 dark:text-red-400 shadow-red-500/20',
        question: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400 shadow-indigo-500/20'
    };

    const iconComponent = {
        play: <PlayIcon className="w-8 h-8 ml-0.5" />,
        check: <CheckCircleIcon className="w-8 h-8" />,
        warning: <ExclamationTriangleIcon className="w-8 h-8" />,
        trash: <TrashIcon className="w-8 h-8" />,
        question: <QuestionMarkCircleIcon className="w-8 h-8" />
    };

    return (
        <Modal isOpen={isOpen} onClose={onClose} title={title} size="md">
            <div className="flex flex-col items-center text-center p-2 sm:p-4 animate-fade-in">
                {/* Icon Circle */}
                <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 shadow-lg ${iconBg[icon] || iconBg.question} animate-bounce-subtle`}>
                    {iconComponent[icon] || iconComponent.question}
                </div>
                
                {/* Message */}
                <p className="text-sm font-medium text-slate-600 dark:text-slate-300 max-w-sm mb-8 leading-relaxed">
                    {message}
                </p>
                
                {/* Action Buttons */}
                <div className="w-full flex flex-col sm:flex-row gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={isLoading}
                        className="w-full sm:w-1/2 py-3.5 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors uppercase tracking-wider"
                    >
                        {cancelText}
                    </button>
                    <button
                        type="button"
                        onClick={onConfirm}
                        disabled={isLoading}
                        className={`w-full sm:w-1/2 py-3.5 px-4 rounded-xl text-white font-black text-sm transition-all transform hover:scale-[1.01] active:scale-[0.99] shadow-lg uppercase tracking-wider flex items-center justify-center gap-2 ${confirmColor}`}
                    >
                        {isLoading ? (
                            <svg className="animate-spin h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                            </svg>
                        ) : confirmText}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
