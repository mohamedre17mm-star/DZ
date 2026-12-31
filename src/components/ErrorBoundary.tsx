import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('UI ErrorBoundary caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7FAFC] p-6 text-center">
          <div className="max-w-md w-full bg-white border border-[#E4ECF1] rounded-2xl p-8">
            <h1 className="text-xl font-bold text-[#0D2230]">
              حدث خطأ غير متوقع / Une erreur est survenue
            </h1>
            <p className="mt-3 text-sm text-[#526575] leading-relaxed">
              يرجى إعادة تحميل الصفحة للمتابعة. / Veuillez recharger la page pour continuer.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-6 py-2.5 rounded-xl bg-[#0E7C86] text-white text-sm font-semibold hover:bg-[#0A626B] transition-colors cursor-pointer"
            >
              إعادة التحميل / Recharger
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
