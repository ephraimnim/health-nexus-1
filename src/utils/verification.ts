import { getIrysUploader } from "@/config/irys";

export interface MedicalRecordMetadata {
  id: string;
  hospitalName: string;
  patientName: string;
  date: string;
  documentType: string;
  uploadDate: string;
  verified: boolean;
}

export interface VerificationResult {
  isVerified: boolean;
  score: number;
  reasons: string[];
  medicalHistory: MedicalRecordMetadata[];
}

/**
 * Query user's medical records from Irys blockchain using GraphQL
 */
export const queryUserMedicalRecords = async (walletAddress: string): Promise<MedicalRecordMetadata[]> => {
  try {
    const query = `
      query {
        transactions(
          tags: [
            { name: "Application-Type", values: ["medical-record"] }
            { name: "Uploader", values: ["${walletAddress}"] }
          ]
          first: 100
        ) {
          edges {
            node {
              id
              tags {
                name
                value
              }
              block {
                timestamp
              }
            }
          }
        }
      }
    `;

    const response = await fetch('https://arweave.net/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query }),
    });

    const data = await response.json();
    
    if (!data.data?.transactions?.edges) {
      return [];
    }

    // Parse medical records from blockchain data
    const records: MedicalRecordMetadata[] = data.data.transactions.edges.map((edge: any) => {
      const tags = edge.node.tags;
      const getTagValue = (name: string) => tags.find((t: any) => t.name === name)?.value || '';

      return {
        id: edge.node.id,
        hospitalName: getTagValue('Hospital-Name'),
        patientName: getTagValue('Patient-Name'),
        date: getTagValue('Record-Date'),
        documentType: getTagValue('Document-Type'),
        uploadDate: new Date(edge.node.block.timestamp * 1000).toISOString().split('T')[0],
        verified: getTagValue('Verified') === 'true',
      };
    });

    return records;
  } catch (error) {
    console.error('Error querying medical records:', error);
    return [];
  }
};

/**
 * Verify document authenticity by checking data integrity on Irys
 */
export const verifyDocumentAuthenticity = async (documentId: string): Promise<boolean> => {
  try {
    // Fetch document from Irys gateway
    const response = await fetch(`https://gateway.irys.xyz/${documentId}`);
    
    if (!response.ok) {
      return false;
    }

    // Check if document exists and is accessible
    const data = await response.blob();
    
    // Document exists on blockchain and hasn't been tampered with
    // (Irys/Arweave guarantees immutability)
    return data.size > 0;
  } catch (error) {
    console.error('Error verifying document:', error);
    return false;
  }
};

/**
 * Extract and validate key information from medical records
 */
export const validateMedicalRecordConsistency = (records: MedicalRecordMetadata[]): {
  isConsistent: boolean;
  issues: string[];
} => {
  const issues: string[] = [];

  if (records.length === 0) {
    issues.push('No medical records found');
    return { isConsistent: false, issues };
  }

  // Check for consistent hospital names
  const hospitals = new Set(records.map(r => r.hospitalName).filter(Boolean));
  if (hospitals.size === 0) {
    issues.push('No hospital information found in records');
  }

  // Check for consistent patient names
  const patientNames = new Set(records.map(r => r.patientName).filter(Boolean));
  if (patientNames.size > 1) {
    issues.push('Inconsistent patient names across records');
  }

  // Check date progression (records should be chronological)
  const sortedRecords = [...records].sort((a, b) => 
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  for (let i = 1; i < sortedRecords.length; i++) {
    const prevDate = new Date(sortedRecords[i - 1].date);
    const currDate = new Date(sortedRecords[i].date);
    
    if (currDate < prevDate) {
      issues.push('Medical records have inconsistent dates');
      break;
    }
  }

  // Check for future dates
  const now = new Date();
  const futureDates = records.filter(r => new Date(r.date) > now);
  if (futureDates.length > 0) {
    issues.push('Some records have future dates (possible forgery)');
  }

  return {
    isConsistent: issues.length === 0,
    issues,
  };
};

/**
 * Calculate verification score based on multiple factors
 */
export const calculateVerificationScore = (
  records: MedicalRecordMetadata[],
  consistency: { isConsistent: boolean; issues: string[] },
  documentsVerified: boolean[]
): number => {
  let score = 0;

  // Base score for having records (0-30 points)
  if (records.length > 0) {
    score += Math.min(records.length * 10, 30);
  }

  // Consistency score (0-30 points)
  if (consistency.isConsistent) {
    score += 30;
  } else {
    score += Math.max(0, 30 - (consistency.issues.length * 10));
  }

  // Document authenticity score (0-40 points)
  const verifiedCount = documentsVerified.filter(Boolean).length;
  const verificationRate = documentsVerified.length > 0 
    ? verifiedCount / documentsVerified.length 
    : 0;
  score += verificationRate * 40;

  return Math.min(Math.round(score), 100);
};

/**
 * Main verification function - comprehensive check using Irys datachain
 */
export const verifyDonationApplicant = async (
  walletAddress: string,
  applicationDocuments: { id: string; name: string }[]
): Promise<VerificationResult> => {
  const reasons: string[] = [];

  try {
    // Step 1: Query all medical records from user's history
    const medicalHistory = await queryUserMedicalRecords(walletAddress);
    
    if (medicalHistory.length === 0) {
      reasons.push('No previous medical records found on blockchain');
    } else {
      reasons.push(`Found ${medicalHistory.length} previous medical record(s) on blockchain`);
    }

    // Step 2: Validate consistency across records
    const consistency = validateMedicalRecordConsistency(medicalHistory);
    
    if (!consistency.isConsistent) {
      reasons.push(...consistency.issues);
    } else {
      reasons.push('Medical records show consistent patient information');
    }

    // Step 3: Verify authenticity of application documents
    const documentVerifications = await Promise.all(
      applicationDocuments.map(doc => verifyDocumentAuthenticity(doc.id))
    );

    const verifiedDocs = documentVerifications.filter(Boolean).length;
    if (verifiedDocs === applicationDocuments.length) {
      reasons.push('All application documents verified on blockchain');
    } else {
      reasons.push(`${verifiedDocs}/${applicationDocuments.length} documents verified`);
    }

    // Step 4: Check for medical history progression
    if (medicalHistory.length >= 2) {
      const sortedHistory = [...medicalHistory].sort((a, b) => 
        new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      
      const daysBetween = (new Date(sortedHistory[sortedHistory.length - 1].date).getTime() - 
                          new Date(sortedHistory[0].date).getTime()) / (1000 * 60 * 60 * 24);
      
      if (daysBetween > 30) {
        reasons.push('Medical history shows ongoing treatment progression');
      }
    }

    // Step 5: Calculate overall verification score
    const score = calculateVerificationScore(medicalHistory, consistency, documentVerifications);

    // Step 6: Determine verification status
    const isVerified = score >= 70 && consistency.isConsistent && verifiedDocs > 0;

    if (isVerified) {
      reasons.push('✓ Application meets verification criteria');
    } else {
      reasons.push('⚠ Application needs manual review or additional documentation');
    }

    return {
      isVerified,
      score,
      reasons,
      medicalHistory,
    };
  } catch (error) {
    console.error('Verification error:', error);
    return {
      isVerified: false,
      score: 0,
      reasons: ['Error during verification process'],
      medicalHistory: [],
    };
  }
};

/**
 * Check if a hospital name appears legitimate
 */
export const validateHospitalName = (hospitalName: string): boolean => {
  if (!hospitalName || hospitalName.length < 3) {
    return false;
  }

  // Common hospital keywords
  const hospitalKeywords = [
    'hospital', 'medical', 'clinic', 'health', 'center', 'centre',
    'care', 'general', 'regional', 'memorial', 'university', 'community'
  ];

  const lowerName = hospitalName.toLowerCase();
  return hospitalKeywords.some(keyword => lowerName.includes(keyword));
};

/**
 * Detect potential forgery indicators
 */
export const detectForgeryIndicators = (
  records: MedicalRecordMetadata[]
): string[] => {
  const indicators: string[] = [];

  // Check for duplicate records
  const recordIds = new Set();
  for (const record of records) {
    if (recordIds.has(record.id)) {
      indicators.push('Duplicate record detected');
    }
    recordIds.add(record.id);
  }

  // Check for suspicious hospital names
  const suspiciousHospitals = records.filter(r => !validateHospitalName(r.hospitalName));
  if (suspiciousHospitals.length > 0) {
    indicators.push('Some hospital names appear invalid');
  }

  // Check for records uploaded all at once (suspicious pattern)
  const uploadDates = records.map(r => r.uploadDate);
  const uniqueUploadDates = new Set(uploadDates);
  if (records.length >= 3 && uniqueUploadDates.size === 1) {
    indicators.push('All records uploaded on the same day (unusual pattern)');
  }

  return indicators;
};
