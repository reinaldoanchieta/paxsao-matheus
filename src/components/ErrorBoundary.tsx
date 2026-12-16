import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
  quotaLink: string | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = {
      hasError: false,
      message: '',
      quotaLink: null,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let message = error?.message || 'Ocorreu um erro inesperado no sistema.';
    let quotaLink: string | null = null;

    try {
      const parsed = JSON.parse(message);
      if (parsed && typeof parsed.error === 'string') {
        const rawErr = parsed.error;
        if (rawErr.includes('Missing or insufficient permissions')) {
          message =
            'Permissão insuficiente no Firebase Firestore. Verifique se sua conta Google está autenticada com e-mail verificado.';
        } else if (rawErr.includes('Quota exceeded')) {
          message =
            'Cota diária gratuita do Firebase Firestore excedida. A cota será redefinida à meia-noite (horário do Pacífico).';
          if (rawErr.includes('Free daily')) {
            quotaLink = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
          }
        } else {
          message = rawErr;
        }
      }
    } catch {
      if (message.includes('Quota exceeded')) {
        message =
          'Cota diária gratuita do Firebase Firestore excedida. A cota será redefinida à meia-noite (horário do Pacífico).';
      }
    }

    return {
      hasError: true,
      message,
      quotaLink,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('Application ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-6 space-y-4 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Algo deu errado
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {this.state.message}
              </p>
              {this.state.quotaLink && (
                <p className="pt-1">
                  <a
                    href={this.state.quotaLink}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Abrir painel do Firestore no Firebase Console
                  </a>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Recarregar Sistema</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
