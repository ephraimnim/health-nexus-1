import { Link, useLocation } from "react-router-dom";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Activity } from "lucide-react";

export default function Navbar() {
  const location = useLocation();

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center gap-2">
            <Activity className="w-8 h-8 text-teal-600" />
            <span className="text-xl font-bold text-gray-900">
              Health <span className="text-teal-600">Nexus</span>
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link
              to="/records"
              className={`text-sm font-medium transition-colors ${
                isActive("/records")
                  ? "text-teal-600"
                  : "text-gray-700 hover:text-teal-600"
              }`}
            >
              Records
            </Link>
            <Link
              to="/tracker"
              className={`text-sm font-medium transition-colors ${
                isActive("/tracker")
                  ? "text-teal-600"
                  : "text-gray-700 hover:text-teal-600"
              }`}
            >
              Tracker
            </Link>
            <Link
              to="/donate"
              className={`text-sm font-medium transition-colors ${
                isActive("/donate")
                  ? "text-teal-600"
                  : "text-gray-700 hover:text-teal-600"
              }`}
            >
              Donate
            </Link>
            <Link
              to="/profile"
              className={`text-sm font-medium transition-colors ${
                isActive("/profile")
                  ? "text-teal-600"
                  : "text-gray-700 hover:text-teal-600"
              }`}
            >
              Profile
            </Link>
          </div>

          <ConnectButton />
        </div>
      </div>
    </nav>
  );
}
