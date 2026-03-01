export function showBrowserNotification(title: string, options?: NotificationOptions) {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
        navigator.serviceWorker.getRegistration().then(reg => {
            if (reg) {
                reg.showNotification(title, { icon: '/icon.svg', ...options });
            } else {
                new Notification(title, { icon: '/icon.svg', ...options });
            }
        });
    }
}
