import { Link } from "react-router-dom";
import { Shield, Database, Users, Heart, Lock, Share2, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Navbar from "@/components/Navbar";

export default function Index() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-teal-50 to-white py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto">
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6">
              Your Digital Health Companion.{" "}
              <span className="text-teal-600">Simple. Secure. Supportive.</span>
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 mb-8 leading-relaxed">
              Manage your medical records on the blockchain, track your wellness journey, 
              and support those in need—all powered by Irys decentralized storage.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/records">
                <Button size="lg" className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-6 text-lg rounded-xl">
                  Access My Records
                </Button>
              </Link>
              <Link to="/donate">
                <Button size="lg" variant="outline" className="border-teal-600 text-teal-600 hover:bg-teal-50 px-8 py-6 text-lg rounded-xl">
                  Support Others
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4">
              Secure Storage & Easy Access
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Your health data deserves the highest level of security and accessibility
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card className="border-2 border-gray-100 hover:border-teal-200 transition-all rounded-2xl shadow-sm hover:shadow-md">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center mb-6">
                  <Lock className="w-7 h-7 text-teal-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Privacy First</h3>
                <p className="text-gray-600 leading-relaxed">
                  Bank-grade encryption on Irys blockchain ensures your medical records 
                  remain private and secure, accessible only by you.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-gray-100 hover:border-teal-200 transition-all rounded-2xl shadow-sm hover:shadow-md">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center mb-6">
                  <Database className="w-7 h-7 text-teal-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Centralized History</h3>
                <p className="text-gray-600 leading-relaxed">
                  All your medical records, prescriptions, and health data in one 
                  decentralized location, accessible from anywhere.
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-gray-100 hover:border-teal-200 transition-all rounded-2xl shadow-sm hover:shadow-md">
              <CardContent className="p-8">
                <div className="w-14 h-14 bg-teal-100 rounded-xl flex items-center justify-center mb-6">
                  <Share2 className="w-7 h-7 text-teal-600" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">Sharing Control</h3>
                <p className="text-gray-600 leading-relaxed">
                  Granular permission management lets you decide who can access 
                  your records and for how long.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Mission Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-6">
                Our Mission: <span className="text-teal-600">Health for All</span>
              </h2>
              <p className="text-lg text-gray-600 mb-6 leading-relaxed">
                Health Nexus is more than a platform—it's a movement. We believe 
                healthcare should be accessible, transparent, and community-driven. 
                Through blockchain technology, we're creating a world where medical 
                records are secure and assistance reaches those who need it most.
              </p>
              <p className="text-lg text-gray-600 leading-relaxed">
                Every donation made through our platform is transparent, traceable, 
                and goes directly to verified individuals in need, powered by Irys tokens.
              </p>
            </div>

            <div className="space-y-6">
              <Card className="bg-teal-600 text-white rounded-2xl shadow-lg">
                <CardContent className="p-8">
                  <Shield className="w-12 h-12 mb-4" />
                  <h3 className="text-2xl font-bold mb-2">Blockchain Security</h3>
                  <p className="text-teal-100 leading-relaxed">
                    Your medical records are encrypted and stored permanently on the Irys blockchain, 
                    ensuring they can never be lost, tampered with, or accessed without your permission.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 text-white rounded-2xl shadow-lg">
                <CardContent className="p-8">
                  <Heart className="w-12 h-12 mb-4" />
                  <h3 className="text-2xl font-bold mb-2">Community Support</h3>
                  <p className="text-gray-300 leading-relaxed">
                    Connect with verified patients in need and make transparent donations using IRYS tokens. 
                    Every contribution is traceable and goes directly to those who need it most.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="flex items-center gap-2">
              <Activity className="w-6 h-6 text-teal-400" />
              <span className="text-lg font-bold">
                Health <span className="text-teal-400">Nexus</span>
              </span>
            </div>
            <div className="flex gap-8 text-sm text-gray-400">
              <a href="#" className="hover:text-teal-400 transition-colors">
                Privacy Policy
              </a>
              <a href="#" className="hover:text-teal-400 transition-colors">
                Terms of Service
              </a>
            </div>
            <div className="text-sm text-gray-400">
              © 2025 Health Nexus. Powered by Irys.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
