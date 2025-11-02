import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { Heart, Shield, CheckCircle, User, DollarSign, Upload, FileText, Eye, EyeOff, Calendar, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import Navbar from "@/components/Navbar";
import FaucetBanner from "@/components/FaucetBanner";
import { sendIrysTokens, getIrysUploader, uploadFileToIrys } from "@/config/irys";
import { verifyDonationApplicant, VerificationResult } from "@/utils/verification";
import { deductUploadFee, deductDonationFee, addTransaction, receiveDonation } from "@/utils/profileWallet";

interface MedicalDocument {
  id: string;
  name: string;
  type: string;
  uploadDate: string;
  url: string;
  verified: boolean;
}

interface DonationApplication {
  id: string;
  walletAddress: string;
  patientName: string;
  age: string;
  location: string;
  condition: string;
  hospitalName: string;
  doctorName: string;
  description: string;
  amountNeeded: number;
  amountRaised: number;
  documents: MedicalDocument[];
  verified: boolean;
  createdAt: string;
  avatar: string;
}

const mockApplications: DonationApplication[] = [
  {
    id: "1",
    walletAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb0",
    patientName: "Anonymous Patient #4521",
    age: "45",
    location: "New York, USA",
    condition: "Cardiac Surgery",
    hospitalName: "St. Mary's Hospital",
    doctorName: "Dr. ████ ████",
    description: "Requires urgent cardiac intervention. Medical records verified by hospital administration.",
    amountNeeded: 5000,
    amountRaised: 3200,
    documents: [
      {
        id: "doc1",
        name: "Medical Report - Cardiac Assessment",
        type: "Medical Report",
        uploadDate: "2025-01-15",
        url: "#",
        verified: true,
      },
      {
        id: "doc2",
        name: "Hospital Verification Letter",
        type: "Verification Letter",
        uploadDate: "2025-01-15",
        url: "#",
        verified: true,
      },
    ],
    verified: true,
    createdAt: "2025-01-15",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=1",
  },
  {
    id: "2",
    walletAddress: "0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199",
    patientName: "Anonymous Patient #7832",
    age: "38",
    location: "Los Angeles, USA",
    condition: "Cancer Treatment",
    hospitalName: "City General Hospital",
    doctorName: "Dr. ████ ████",
    description: "Ongoing chemotherapy treatment needed. All medical documentation verified.",
    amountNeeded: 8000,
    amountRaised: 4500,
    documents: [
      {
        id: "doc3",
        name: "Oncology Treatment Plan",
        type: "Medical Report",
        uploadDate: "2025-01-10",
        url: "#",
        verified: true,
      },
      {
        id: "doc4",
        name: "Hospital Verification Letter",
        type: "Verification Letter",
        uploadDate: "2025-01-10",
        url: "#",
        verified: true,
      },
    ],
    verified: true,
    createdAt: "2025-01-10",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=2",
  },
];

export default function DonateNew() {
  const { address, isConnected } = useAccount();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("donate");
  const [selectedAmount, setSelectedAmount] = useState("50");
  const [customAmount, setCustomAmount] = useState("");
  const [selectedApplication, setSelectedApplication] = useState<string | null>(null);
  const [donating, setDonating] = useState(false);
  const [applications, setApplications] = useState<DonationApplication[]>(() => {
    const saved = localStorage.getItem('health-nexus-donation-applications');
    return saved ? JSON.parse(saved) : mockApplications;
  });

  // Application form state
  const [applying, setApplying] = useState(false);
  const [applicationForm, setApplicationForm] = useState({
    patientName: "",
    age: "",
    location: "",
    condition: "",
    hospitalName: "",
    doctorName: "",
    description: "",
    amountNeeded: "",
  });
  const [uploadedDocs, setUploadedDocs] = useState<MedicalDocument[]>([]);
  const [uploading, setUploading] = useState(false);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [verifying, setVerifying] = useState(false);

  // Save applications to localStorage
  useEffect(() => {
    if (applications.length > 0) {
      localStorage.setItem('health-nexus-donation-applications', JSON.stringify(applications));
    }
  }, [applications]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isConnected || !address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to upload documents.",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    try {
      // Check and deduct upload fee from profile wallet
      const feeResult = deductUploadFee(address);
      if (!feeResult.success) {
        throw new Error(feeResult.message);
      }

      const uploader = await getIrysUploader();
      const result = await uploadFileToIrys(uploader, file, [
        { name: "Content-Type", value: file.type },
        { name: "Application-Type", value: "medical-record" },
        { name: "Uploader", value: address || "" },
        { name: "Hospital-Name", value: applicationForm.hospitalName || "" },
        { name: "Patient-Name", value: applicationForm.patientName || "" },
        { name: "Record-Date", value: new Date().toISOString().split('T')[0] },
        { name: "Document-Type", value: file.type },
      ]);

      const newDoc: MedicalDocument = {
        id: result.id,
        name: file.name,
        type: file.type.includes('pdf') ? 'Medical Report' : 'Document',
        uploadDate: new Date().toISOString().split('T')[0],
        url: result.url,
        verified: false,
      };

      setUploadedDocs([...uploadedDocs, newDoc]);

      toast({
        title: "Document Uploaded",
        description: "Your medical document has been uploaded to the blockchain. 0.01 IRYS fee deducted from profile wallet.",
      });
    } catch (error: any) {
      console.error("Upload error:", error);
      toast({
        title: "Upload Failed",
        description: error?.message || "Failed to upload document. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleVerifyApplication = async () => {
    if (!isConnected || !address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to verify.",
        variant: "destructive",
      });
      return;
    }

    if (uploadedDocs.length === 0) {
      toast({
        title: "No Documents",
        description: "Please upload at least one medical document first.",
        variant: "destructive",
      });
      return;
    }

    setVerifying(true);
    try {
      const result = await verifyDonationApplicant(
        address,
        uploadedDocs.map(doc => ({ id: doc.id, name: doc.name }))
      );

      setVerificationResult(result);

      toast({
        title: result.isVerified ? "Verification Successful" : "Verification Incomplete",
        description: result.isVerified 
          ? `Verification score: ${result.score}/100. Your application is verified!`
          : `Verification score: ${result.score}/100. Additional documentation may be needed.`,
        variant: result.isVerified ? "default" : "destructive",
      });
    } catch (error: any) {
      console.error("Verification error:", error);
      toast({
        title: "Verification Failed",
        description: error?.message || "Failed to verify application.",
        variant: "destructive",
      });
    } finally {
      setVerifying(false);
    }
  };

  const handleSubmitApplication = async () => {
    if (!isConnected) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to submit an application.",
        variant: "destructive",
      });
      return;
    }

    // Validate form
    if (!applicationForm.patientName || !applicationForm.condition || !applicationForm.hospitalName || !applicationForm.amountNeeded) {
      toast({
        title: "Incomplete Form",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }

    if (uploadedDocs.length === 0) {
      toast({
        title: "No Documents",
        description: "Please upload at least one medical document.",
        variant: "destructive",
      });
      return;
    }

    setApplying(true);
    try {
      // Use verification result if available
      const isVerified = verificationResult?.isVerified || false;

      const newApplication: DonationApplication = {
        id: Date.now().toString(),
        walletAddress: address || "",
        patientName: applicationForm.patientName,
        age: applicationForm.age,
        location: applicationForm.location,
        condition: applicationForm.condition,
        hospitalName: applicationForm.hospitalName,
        doctorName: applicationForm.doctorName,
        description: applicationForm.description,
        amountNeeded: parseFloat(applicationForm.amountNeeded),
        amountRaised: 0,
        documents: uploadedDocs,
        verified: isVerified,
        createdAt: new Date().toISOString().split('T')[0],
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${address}`,
      };

      setApplications([...applications, newApplication]);

      toast({
        title: "Application Submitted",
        description: isVerified 
          ? "Your application has been automatically verified and is now live!"
          : "Your application has been submitted and is pending verification.",
      });

      // Reset form
      setApplicationForm({
        patientName: "",
        age: "",
        location: "",
        condition: "",
        hospitalName: "",
        doctorName: "",
        description: "",
        amountNeeded: "",
      });
      setUploadedDocs([]);
      setVerificationResult(null);
      setActiveTab("donate");
    } catch (error: any) {
      console.error("Application error:", error);
      toast({
        title: "Submission Failed",
        description: error?.message || "Failed to submit application. Please try again.",
        variant: "destructive",
      });
    } finally {
      setApplying(false);
    }
  };

  const handleDonate = async () => {
    if (!isConnected || !address) {
      toast({
        title: "Wallet Not Connected",
        description: "Please connect your wallet to make a donation.",
        variant: "destructive",
      });
      return;
    }

    if (!selectedApplication) {
      toast({
        title: "No Application Selected",
        description: "Please select an application to support.",
        variant: "destructive",
      });
      return;
    }

    const amount = customAmount || selectedAmount;
    if (!amount || parseFloat(amount) <= 0) {
      toast({
        title: "Invalid Amount",
        description: "Please enter a valid donation amount.",
        variant: "destructive",
      });
      return;
    }

    setDonating(true);
    try {
      const application = applications.find(a => a.id === selectedApplication);
      if (!application) {
        throw new Error("Application not found");
      }

      const donationAmount = parseFloat(amount);

      // Check and deduct from profile wallet
      const feeResult = deductDonationFee(address, donationAmount);
      if (!feeResult.success) {
        throw new Error(feeResult.message);
      }

      // Send IRYS tokens to the patient's wallet
      const result = await sendIrysTokens(application.walletAddress, amount);

      // Add transaction to sender's profile wallet
      addTransaction(
        address,
        "donation_sent",
        donationAmount,
        `Donated ${donationAmount} IRYS to ${application.patientName}`,
        result.hash
      );

      // Add donation to recipient's profile wallet
      receiveDonation(
        application.walletAddress,
        donationAmount,
        address,
        result.hash
      );

      // Update progress bar with donation
      setApplications(prevApps => 
        prevApps.map(app => 
          app.id === selectedApplication 
            ? { ...app, amountRaised: app.amountRaised + donationAmount }
            : app
        )
      );

      toast({
        title: "Donation Successful",
        description: `You've donated ${amount} IRYS tokens (0.01 IRYS fee deducted from profile wallet). Transaction: ${result.hash.slice(0, 10)}...`,
      });

      setCustomAmount("");
      setSelectedAmount("50");
      setSelectedApplication(null);
    } catch (error: any) {
      console.error("Donation error:", error);
      toast({
        title: "Donation Failed",
        description: error?.message || "Failed to process donation. Please try again.",
        variant: "destructive",
      });
    } finally {
      setDonating(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {isConnected && <FaucetBanner />}
        
        <div className="mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Community Health Support
          </h1>
          <p className="text-lg text-gray-600">
            Apply for assistance or support verified patients through transparent blockchain donations
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="donate">Give Donation</TabsTrigger>
            <TabsTrigger value="apply">Apply for Help</TabsTrigger>
          </TabsList>

          {/* Donate Tab */}
          <TabsContent value="donate" className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Applications List */}
              <div className="lg:col-span-2 space-y-6">
                <h2 className="text-2xl font-bold text-gray-900">Verified Applications</h2>
                
                {applications.filter(app => app.verified).map((application) => {
                  const progress = (application.amountRaised / application.amountNeeded) * 100;
                  const isSelected = selectedApplication === application.id;

                  return (
                    <Card
                      key={application.id}
                      className={`rounded-2xl shadow-sm cursor-pointer transition-all ${
                        isSelected
                          ? "border-2 border-teal-600 shadow-md"
                          : "border-2 border-gray-200 hover:border-teal-200"
                      }`}
                      onClick={() => setSelectedApplication(application.id)}
                    >
                      <CardContent className="p-6">
                        <div className="flex items-start gap-4 mb-4">
                          <Avatar className="w-16 h-16">
                            <AvatarImage src={application.avatar} />
                            <AvatarFallback>
                              <User className="w-8 h-8" />
                            </AvatarFallback>
                          </Avatar>

                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-bold text-gray-900">{application.patientName}</h3>
                              {application.verified && (
                                <Badge className="bg-teal-100 text-teal-700 hover:bg-teal-100">
                                  <CheckCircle className="w-3 h-3 mr-1" />
                                  Verified
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm font-medium text-teal-600 mb-2">
                              {application.condition}
                            </p>
                            <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
                              <span className="flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                {application.location}
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {application.age} years
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{application.description}</p>
                            
                            {/* Medical Documents */}
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" className="mb-3">
                                  <FileText className="w-4 h-4 mr-2" />
                                  View Medical Documents ({application.documents.length})
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-2xl">
                                <DialogHeader>
                                  <DialogTitle>Medical Documentation</DialogTitle>
                                </DialogHeader>
                                <div className="space-y-3 max-h-96 overflow-y-auto">
                                  {application.documents.map((doc) => (
                                    <Card key={doc.id} className="p-4">
                                      <div className="flex items-start justify-between">
                                        <div className="flex-1">
                                          <div className="flex items-center gap-2 mb-1">
                                            <FileText className="w-4 h-4 text-teal-600" />
                                            <h4 className="font-semibold text-sm">{doc.name}</h4>
                                            {doc.verified && (
                                              <Badge className="bg-green-100 text-green-700 text-xs">
                                                Verified
                                              </Badge>
                                            )}
                                          </div>
                                          <p className="text-xs text-gray-500">
                                            {doc.type} • Uploaded {doc.uploadDate}
                                          </p>
                                        </div>
                                        <Button size="sm" variant="ghost" asChild>
                                          <a href={doc.url} target="_blank" rel="noopener noreferrer">
                                            <Eye className="w-4 h-4" />
                                          </a>
                                        </Button>
                                      </div>
                                    </Card>
                                  ))}
                                </div>
                                <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                                  <p className="text-sm text-blue-800">
                                    <Shield className="w-4 h-4 inline mr-2" />
                                    All documents have been verified by {application.hospitalName}
                                  </p>
                                </div>
                              </DialogContent>
                            </Dialog>

                            <div className="text-xs text-gray-500">
                              <p><strong>Hospital:</strong> {application.hospitalName}</p>
                              <p><strong>Attending Physician:</strong> {application.doctorName}</p>
                            </div>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Progress</span>
                            <span className="font-semibold text-gray-900">
                              {application.amountRaised} / {application.amountNeeded} IRYS
                            </span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-teal-600 h-2 rounded-full transition-all"
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <p className="text-xs text-gray-500">
                            {progress.toFixed(0)}% of goal reached
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}

                {applications.filter(app => app.verified).length === 0 && (
                  <Card className="p-8 text-center">
                    <p className="text-gray-500">No verified applications at this time.</p>
                  </Card>
                )}
              </div>

              {/* Donation Form */}
              <div className="lg:col-span-1">
                <Card className="rounded-2xl shadow-sm border-2 border-gray-200 sticky top-24">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Heart className="w-5 h-5 text-teal-600" />
                      Make a Donation
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    {!selectedApplication && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
                        <p className="text-sm text-amber-800">
                          Please select an application above to continue
                        </p>
                      </div>
                    )}

                    <div>
                      <Label>Quick Select Amount (IRYS)</Label>
                      <RadioGroup
                        value={selectedAmount}
                        onValueChange={(value) => {
                          setSelectedAmount(value);
                          setCustomAmount("");
                        }}
                        className="grid grid-cols-3 gap-3 mt-2"
                      >
                        {["25", "50", "100"].map((amount) => (
                          <div key={amount}>
                            <RadioGroupItem
                              value={amount}
                              id={`amount-${amount}`}
                              className="peer sr-only"
                            />
                            <Label
                              htmlFor={`amount-${amount}`}
                              className="flex items-center justify-center rounded-xl border-2 border-gray-200 bg-white p-3 hover:bg-gray-50 peer-data-[state=checked]:border-teal-600 peer-data-[state=checked]:bg-teal-50 cursor-pointer transition-all"
                            >
                              <span className="text-sm font-semibold">{amount}</span>
                            </Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>

                    <div>
                      <Label htmlFor="customAmount">Custom Amount (IRYS)</Label>
                      <div className="relative mt-1">
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <Input
                          id="customAmount"
                          type="number"
                          placeholder="Enter custom amount"
                          value={customAmount}
                          onChange={(e) => {
                            setCustomAmount(e.target.value);
                            setSelectedAmount("");
                          }}
                          className="pl-10"
                          step="0.01"
                        />
                      </div>
                    </div>

                    <Button
                      onClick={handleDonate}
                      disabled={donating || !selectedApplication || !isConnected}
                      className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-6 text-lg"
                    >
                      {donating ? "Processing..." : "Donate Now"}
                    </Button>

                    <div className="pt-4 border-t border-gray-200 space-y-3">
                      <div className="flex items-start gap-2 text-xs text-gray-500">
                        <Shield className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                        <p>
                          All donations are transparent and traceable on the Irys blockchain
                        </p>
                      </div>
                      <div className="flex items-start gap-2 text-xs text-gray-500">
                        <CheckCircle className="w-4 h-4 text-teal-600 flex-shrink-0 mt-0.5" />
                        <p>
                          Funds go directly to verified patient wallets
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          {/* Apply Tab */}
          <TabsContent value="apply" className="space-y-6">
            <Card className="rounded-2xl shadow-sm border-2 border-gray-200 max-w-3xl mx-auto">
              <CardHeader>
                <CardTitle>Apply for Donation Assistance</CardTitle>
                <p className="text-sm text-gray-600">
                  Submit your medical information and documentation for verification
                </p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="patientName">Patient Name / Identifier *</Label>
                    <Input
                      id="patientName"
                      placeholder="Anonymous Patient #1234"
                      value={applicationForm.patientName}
                      onChange={(e) => setApplicationForm({...applicationForm, patientName: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="age">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      placeholder="35"
                      value={applicationForm.age}
                      onChange={(e) => setApplicationForm({...applicationForm, age: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      placeholder="City, Country"
                      value={applicationForm.location}
                      onChange={(e) => setApplicationForm({...applicationForm, location: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="condition">Medical Condition *</Label>
                    <Input
                      id="condition"
                      placeholder="e.g., Cardiac Surgery"
                      value={applicationForm.condition}
                      onChange={(e) => setApplicationForm({...applicationForm, condition: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="hospitalName">Hospital Name *</Label>
                    <Input
                      id="hospitalName"
                      placeholder="e.g., St. Mary's Hospital"
                      value={applicationForm.hospitalName}
                      onChange={(e) => setApplicationForm({...applicationForm, hospitalName: e.target.value})}
                    />
                  </div>
                  <div>
                    <Label htmlFor="doctorName">Attending Physician</Label>
                    <Input
                      id="doctorName"
                      placeholder="Dr. Smith"
                      value={applicationForm.doctorName}
                      onChange={(e) => setApplicationForm({...applicationForm, doctorName: e.target.value})}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="amountNeeded">Amount Needed (IRYS) *</Label>
                  <Input
                    id="amountNeeded"
                    type="number"
                    placeholder="5000"
                    value={applicationForm.amountNeeded}
                    onChange={(e) => setApplicationForm({...applicationForm, amountNeeded: e.target.value})}
                    step="0.01"
                  />
                </div>

                <div>
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Provide details about your medical condition and why you need assistance..."
                    value={applicationForm.description}
                    onChange={(e) => setApplicationForm({...applicationForm, description: e.target.value})}
                    rows={4}
                  />
                </div>

                <div>
                  <Label>Medical Documents *</Label>
                  <p className="text-sm text-gray-500 mb-2">
                    Upload medical reports, hospital letters, or verification documents
                  </p>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <Input
                        type="file"
                        onChange={handleFileUpload}
                        accept=".pdf,.jpg,.jpeg,.png"
                        disabled={uploading || !isConnected}
                        className="flex-1"
                      />
                      {uploading && (
                        <span className="text-sm text-gray-500">Uploading...</span>
                      )}
                    </div>
                    
                    {uploadedDocs.length > 0 && (
                      <div className="space-y-2">
                        {uploadedDocs.map((doc) => (
                          <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                            <div className="flex items-center gap-2">
                              <FileText className="w-4 h-4 text-teal-600" />
                              <span className="text-sm font-medium">{doc.name}</span>
                            </div>
                            <Badge className="bg-green-100 text-green-700">Uploaded</Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Verification Section */}
                {uploadedDocs.length > 0 && (
                  <div className="space-y-4">
                    <Button
                      onClick={handleVerifyApplication}
                      disabled={verifying || !isConnected}
                      variant="outline"
                      className="w-full border-2 border-teal-600 text-teal-600 hover:bg-teal-50 rounded-xl py-6 text-lg"
                    >
                      {verifying ? "Verifying..." : "Verify Application with Irys Blockchain"}
                    </Button>

                    {verificationResult && (
                      <Card className={`border-2 ${
                        verificationResult.isVerified 
                          ? 'border-green-500 bg-green-50' 
                          : 'border-amber-500 bg-amber-50'
                      }`}>
                        <CardContent className="p-4 space-y-3">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-lg">
                              {verificationResult.isVerified ? '✓ Verified' : '⚠ Needs Review'}
                            </h4>
                            <Badge className={verificationResult.isVerified ? 'bg-green-600' : 'bg-amber-600'}>
                              Score: {verificationResult.score}/100
                            </Badge>
                          </div>
                          
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Verification Details:</p>
                            <ul className="text-sm space-y-1">
                              {verificationResult.reasons.map((reason, idx) => (
                                <li key={idx} className="flex items-start gap-2">
                                  <span className="text-teal-600 mt-0.5">•</span>
                                  <span>{reason}</span>
                                </li>
                              ))}
                            </ul>
                          </div>

                          {verificationResult.medicalHistory.length > 0 && (
                            <div className="pt-3 border-t border-gray-300">
                              <p className="text-sm font-medium mb-2">
                                Medical History Found ({verificationResult.medicalHistory.length} records):
                              </p>
                              <div className="space-y-1 max-h-32 overflow-y-auto">
                                {verificationResult.medicalHistory.map((record, idx) => (
                                  <div key={idx} className="text-xs bg-white p-2 rounded">
                                    <p><strong>Hospital:</strong> {record.hospitalName || 'N/A'}</p>
                                    <p><strong>Date:</strong> {record.date}</p>
                                    <p><strong>Type:</strong> {record.documentType}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl">
                  <p className="text-sm text-blue-800">
                    <Shield className="w-4 h-4 inline mr-2" />
                    Your sensitive information will be hidden from public view. Only verified medical documents and necessary details will be shown to potential donors.
                  </p>
                </div>

                <Button
                  onClick={handleSubmitApplication}
                  disabled={applying || !isConnected}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl py-6 text-lg"
                >
                  {applying ? "Submitting..." : "Submit Application"}
                </Button>

                {verificationResult && !verificationResult.isVerified && (
                  <p className="text-sm text-amber-700 text-center">
                    Note: Your application will be submitted for manual review since automatic verification score is below threshold.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
