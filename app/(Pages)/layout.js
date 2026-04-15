import Sidebar from "../Components/Sidebar";
import AuthGuard from "../Components/AuthGuard";

export default function PagesLayout({ children }) {
    return (
        <AuthGuard>
            <div className="flex min-h-screen w-full relative">
                <Sidebar />
                <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
                    {children}
                </div>
            </div>
        </AuthGuard>
    );
}