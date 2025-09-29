import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { 
  Save, 
  Send, 
  FileText, 
  Upload, 
  CheckCircle, 
  AlertCircle,
  Clock,
  Wifi,
  WifiOff,
  CreditCard
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Modal } from '../components/ui/Modal';
import { localStorage } from '../lib/storage';
import { generateId, generateHash } from '../lib/utils';
import { Exam, ExamApplication } from '../types';
import { ArrowLeft, ArrowRight, ExternalLink, Users, Target, Info, Star } from 'lucide-react';

// Form validation schema
const applicationSchema = z.object({
  fullName: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().regex(/^[6-9]\d{9}$/, 'Invalid Indian phone number'),
  dateOfBirth: z.string().min(1, 'Date of birth is required'),
  address: z.string().min(10, 'Address must be at least 10 characters'),
  qualification: z.string().min(1, 'Qualification is required'),
  category: z.string().min(1, 'Category is required'),
  photo: z.any().optional(),
  signature: z.any().optional(),
  idProof: z.any().optional(),
  categoryProof: z.any().optional(),
  dpdpConsent: z.boolean().refine(val => val === true, 'DPDP consent is required')
});

type ApplicationFormData = z.infer<typeof applicationSchema>;

interface ExamApplicationPageProps {
  examId?: string; // Optional prop to pre-select an exam
}

export const ExamApplicationPage: React.FC<ExamApplicationPageProps> = ({ examId }) => {
  const { t } = useTranslation();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<any>(null);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [applicationStep, setApplicationStep] = useState(1);
  const [formData, setFormData] = useState({
    personalInfo: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      dateOfBirth: '',
      gender: '',
      category: '',
      nationality: ''
    },
    academicInfo: {
      qualification: '',
      board: '',
      passingYear: '',
      percentage: '',
      rollNumber: ''
    },
    addressInfo: {
      address: '',
      city: '',
      state: '',
      pincode: '',
      country: ''
    },
    preferences: {
      examCenter: '',
      language: 'English',
      specialAccommodation: 'false',
      accommodationDetails: ''
    }
  });

  // Mock exams data
  const mockExams: Exam[] = [
    // Government Job Exams
    {
      id: 'reet-2025',
      title: 'REET 2025',
      organization: 'REET',
      applicationStartDate: new Date('2025-06-01'),
      applicationEndDate: new Date('2025-07-15'),
      examDate: new Date('2025-09-15'),
      eligibility: 'Bachelor of Education (B.Ed) or equivalent',
      applicationFee: {
        general: 500,
        obc: 350,
        sc: 250,
        st: 250
      },
      vacancies: 15000,
      status: 'upcoming',
      notificationUrl: '#',
      description: 'Rajasthan Eligibility Examination for Teachers (REET) for the recruitment of teachers in Rajasthan.'
    },
    {
      id: 'rajasthan-police-2025',
      title: 'Rajasthan Police Constable Recruitment 2025',
      organization: 'Rajasthan Police',
      applicationStartDate: new Date('2025-05-15'),
      applicationEndDate: new Date('2025-06-30'),
      examDate: new Date('2025-08-10'),
      eligibility: '12th Pass with physical fitness requirements',
      applicationFee: {
        general: 600,
        obc: 400,
        sc: 300,
        st: 300
      },
      vacancies: 5000,
      status: 'upcoming',
      notificationUrl: '#',
      description: 'Recruitment for Constable positions in Rajasthan Police.'
    },
    {
      id: 'up-police-2025',
      title: 'UP Police Recruitment 2025',
      organization: 'UP Police',
      applicationStartDate: new Date('2025-07-01'),
      applicationEndDate: new Date('2025-08-15'),
      examDate: new Date('2025-10-25'),
      eligibility: '12th Pass with physical fitness requirements',
      applicationFee: {
        general: 550,
        obc: 350,
        sc: 250,
        st: 250
      },
      vacancies: 10000,
      status: 'upcoming',
      notificationUrl: '#',
      description: 'Recruitment for various positions in Uttar Pradesh Police.'
    },
    // College Entrance Exams
    {
      id: 'neet-ug-2025',
      title: 'NEET UG 2025',
      organization: 'NTA',
      applicationStartDate: new Date('2025-02-01'),
      applicationEndDate: new Date('2025-03-15'),
      examDate: new Date('2025-05-05'),
      eligibility: '12th Pass with PCB subjects',
      applicationFee: {
        general: 1600,
        obc: 1400,
        sc: 900,
        st: 900
      },
      vacancies: 0, // Not applicable for entrance exams
      status: 'open',
      notificationUrl: '#',
      description: 'National Eligibility cum Entrance Test for admission to MBBS, BDS, AYUSH and other medical courses in India.'
    },
    {
      id: 'cuet-ug-2025',
      title: 'CUET UG 2025',
      organization: 'NTA',
      applicationStartDate: new Date('2025-03-01'),
      applicationEndDate: new Date('2025-04-15'),
      examDate: new Date('2025-05-25'),
      eligibility: '12th Pass',
      applicationFee: {
        general: 800,
        obc: 700,
        sc: 450,
        st: 450
      },
      vacancies: 0, // Not applicable for entrance exams
      status: 'upcoming',
      notificationUrl: '#',
      description: 'Common University Entrance Test for admission to undergraduate programs in central universities across India.'
    },
    // Government Vacancy Exams
    {
      id: 'ssc-cgl-2025',
      title: 'SSC CGL 2025',
      organization: 'SSC',
      applicationStartDate: new Date('2025-04-01'),
      applicationEndDate: new Date('2025-05-15'),
      examDate: new Date('2025-07-10'),
      eligibility: 'Bachelor\'s degree from a recognized university',
      applicationFee: {
        general: 1000,
        obc: 800,
        sc: 500,
        st: 500
      },
      vacancies: 7500,
      status: 'upcoming',
      notificationUrl: '#',
      description: 'Staff Selection Commission Combined Graduate Level Examination for various Group B and Group C posts in government departments.'
    }
  ];

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isDirty }
  } = useForm<ApplicationFormData>({
    resolver: zodResolver(applicationSchema)
  });

  // Set selected exam if examId is provided
  useEffect(() => {
    if (examId) {
      const exam = mockExams.find(e => e.id === examId);
      if (exam) {
        setSelectedExam(exam);
      }
    }
  }, [examId]);

  // Monitor online status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Auto-save draft every 30 seconds
  useEffect(() => {
    const formData = watch();
    
    const autoSave = setInterval(() => {
      if (isDirty && Object.keys(formData).some(key => formData[key as keyof ApplicationFormData])) {
        saveDraft();
      }
    }, 30000);

    return () => clearInterval(autoSave);
  }, [watch, isDirty]);

  const saveDraft = async () => {
    try {
      const formData = watch();
      await localStorage.saveForm({
        id: 'draft-' + Date.now(),
        data: formData,
        savedAt: new Date(),
        type: 'draft'
      });
      // Show brief success indicator
    } catch (error) {
      console.error('Failed to save draft:', error);
    }
  };

  const simulateQueue = async (): Promise<number> => {
    // Simulate queue position assignment
    const position = Math.floor(Math.random() * 20) + 1;
    setQueuePosition(position);
    
    // Simulate queue progression
    for (let i = position; i > 0; i--) {
      await new Promise(resolve => setTimeout(resolve, 500));
      setQueuePosition(i);
    }
    
    return 0;
  };

  const simulatePayment = async (): Promise<boolean> => {
    setPaymentProcessing(true);
    
    // Simulate payment processing
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setPaymentProcessing(false);
    setShowPaymentModal(false);
    
    return true;
  };

  const onSubmit = async (data: ApplicationFormData) => {
    if (!selectedExam) {
      alert('Please select an exam to apply for');
      return;
    }
    
    // Show payment modal
    setShowPaymentModal(true);
  };

  const processApplication = async (data: ApplicationFormData) => {
    setIsSubmitting(true);
    
    try {
      // Add queue processing
      await simulateQueue();
      
      const applicationId = generateId();
      const applicationNumber = `APP${Date.now().toString().substring(5)}${Math.floor(Math.random() * 1000)}`;
      
      const applicationData: ExamApplication = {
        id: applicationId,
        examId: selectedExam!.id,
        userId: 'user-123', // Would be actual user ID in production
        name: data.fullName,
        email: data.email,
        phone: data.phone,
        dateOfBirth: data.dateOfBirth,
        category: data.category,
        applicationNumber,
        paymentStatus: 'completed',
        applicationStatus: isOnline ? 'submitted' : 'draft',
        appliedDate: new Date(),
        documents: {
          // In a real app, these would be file references
          photo: 'photo.jpg',
          signature: 'signature.jpg',
          idProof: 'idproof.pdf',
          categoryProof: data.category !== 'general' ? 'categoryproof.pdf' : undefined
        }
      };

      if (isOnline) {
        // Simulate API submission
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        setSubmissionResult({
          applicationId,
          applicationNumber,
          timestamp: new Date(),
          receiptUrl: '#'
        });
      } else {
        // Save for offline sync
        await localStorage.saveSubmission(applicationData);
        
        setSubmissionResult({
          applicationId,
          applicationNumber,
          timestamp: new Date(),
          offline: true,
          message: 'Saved offline - will sync when online'
        });
      }

      setShowSuccess(true);
      
    } catch (error) {
      console.error('Submission failed:', error);
      alert('Submission failed. Please try again.');
    } finally {
      setIsSubmitting(false);
      setQueuePosition(null);
    }
  };

  const handlePayment = async () => {
    const success = await simulatePayment();
    if (success) {
      const data = watch();
      processApplication(data);
    }
  };

  const downloadReceipt = () => {
    if (!submissionResult) return;

    const receiptContent = `
EXAMVECTOR - APPLICATION RECEIPT

Application Number: ${submissionResult.applicationNumber}
Exam: ${selectedExam?.title}
Applicant: ${watch().fullName}
Submitted On: ${submissionResult.timestamp.toLocaleString()}
Status: ${submissionResult.offline ? 'Offline (Will Sync)' : 'Submitted'}

This is a digitally generated receipt.
For verification, visit: https://examvector.com/verify
    `;

    const blob = new Blob([receiptContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ExamVector_Application_${submissionResult.applicationNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  if (queuePosition !== null && queuePosition > 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center">
            <Clock className="h-16 w-16 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              {t('queue.title')}
            </h2>
            <div className="space-y-4">
              <div>
                <p className="text-gray-600">{t('queue.position')}</p>
                <p className="text-3xl font-bold text-blue-600">#{queuePosition}</p>
              </div>
              <div>
                <p className="text-gray-600">{t('queue.estimated')}</p>
                <p className="text-xl font-semibold">{queuePosition} {t('queue.seconds')}</p>
              </div>
            </div>
            <div className="mt-6">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                  style={{ width: `${Math.max(0, (20 - queuePosition) / 20 * 100)}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4">
            Exam <span className="text-gradient">Application</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Complete your exam application in simple steps. Secure, fast, and reliable.
          </p>
        </div>

        {/* Step Indicator */}
        {renderStepIndicator()}

        {/* Current Step Content */}
        {renderCurrentStep()}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={applicationStep === 1}
            className="flex items-center space-x-2"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Previous</span>
          </Button>

          {applicationStep < 5 ? (
            <Button
              onClick={nextStep}
              className="flex items-center space-x-2 bg-blue-600 hover:bg-blue-700"
            >
              <span>Next</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          ) : (
            <Button className="flex items-center space-x-2 bg-green-600 hover:bg-green-700">
              <span>Pay & Submit</span>
              <CheckCircle className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Help Section */}
        <Card className="mt-8 bg-gradient-to-r from-blue-50 to-emerald-50 border-0">
          <CardContent className="p-6">
            <div className="text-center">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                Need Help?
              </h3>
              <p className="text-gray-600 mb-4">
                Our support team is here to assist you with your application process.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Application Guide
                </Button>
                <Button variant="outline" size="sm">
                  <Users className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
