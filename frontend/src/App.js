import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from './components/ui/button';
import { Input } from './components/ui/input';
import { Label } from './components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './components/ui/dialog';
import { Badge } from './components/ui/badge';
import { Textarea } from './components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './components/ui/select';
import { Calendar } from './components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from './components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Plus, Edit, Trash2, ExternalLink, Award, BookOpen, Building, Calendar as CalendarIconLucide, Clock, User, LogOut } from 'lucide-react';
import './App.css';

const API_BASE_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8001';

const api = axios.create({
  baseURL: API_BASE_URL,
});

// Add request interceptor to include auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function App() {
  const [user, setUser] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState('login'); // 'login' or 'register'
  const [showCertModal, setShowCertModal] = useState(false);
  const [editingCert, setEditingCert] = useState(null);
  
  // Auth form state
  const [authForm, setAuthForm] = useState({
    email: '',
    password: ''
  });
  
  // Certificate form state
  const [certForm, setCertForm] = useState({
    name: '',
    organization: '',
    course_name: '',
    certificate_url: '',
    certificate_id: '',
    description: '',
    category: '',
    completion_status: 'completed',
    start_date: null,
    end_date: null,
    issue_date: null
  });

  // Check if user is authenticated
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      api.get('/api/me')
        .then(response => {
          setUser(response.data);
          fetchCertificates();
        })
        .catch(() => {
          localStorage.removeItem('token');
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const fetchCertificates = async () => {
    try {
      const response = await api.get('/api/certificates');
      setCertificates(response.data);
    } catch (error) {
      console.error('Error fetching certificates:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = authMode === 'login' ? '/api/login' : '/api/register';
      const response = await api.post(endpoint, authForm);
      
      localStorage.setItem('token', response.data.access_token);
      
      // Get user info
      const userResponse = await api.get('/api/me');
      setUser(userResponse.data);
      
      // Fetch certificates
      await fetchCertificates();
      
      setShowAuthModal(false);
      setAuthForm({ email: '', password: '' });
    } catch (error) {
      alert(error.response?.data?.detail || 'Authentication failed');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCertificates([]);
  };

  const handleCertSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingCert) {
        await api.put(`/api/certificates/${editingCert.id}`, certForm);
      } else {
        await api.post('/api/certificates', certForm);
      }
      
      await fetchCertificates();
      setShowCertModal(false);
      setCertForm({
        name: '',
        organization: '',
        course_name: '',
        certificate_url: '',
        certificate_id: '',
        description: '',
        category: '',
        completion_status: 'completed',
        start_date: null,
        end_date: null,
        issue_date: null
      });
      setEditingCert(null);
    } catch (error) {
      alert(error.response?.data?.detail || 'Failed to save certificate');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this certificate?')) {
      try {
        await api.delete(`/api/certificates/${id}`);
        await fetchCertificates();
      } catch (error) {
        alert('Failed to delete certificate');
      }
    }
  };

  const openEditModal = (cert) => {
    setEditingCert(cert);
    setCertForm({
      name: cert.name,
      organization: cert.organization,
      course_name: cert.course_name,
      certificate_url: cert.certificate_url || '',
      certificate_id: cert.certificate_id || '',
      description: cert.description || '',
      category: cert.category || '',
      completion_status: cert.completion_status,
      start_date: cert.start_date ? new Date(cert.start_date) : null,
      end_date: cert.end_date ? new Date(cert.end_date) : null,
      issue_date: cert.issue_date ? new Date(cert.issue_date) : null
    });
    setShowCertModal(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
        {/* Header */}
        <header className="bg-white/70 backdrop-blur-md border-b border-white/20 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex justify-between items-center py-6">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl">
                  <Award className="h-8 w-8 text-white" />
                </div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  CertManager
                </h1>
              </div>
              <Button 
                onClick={() => setShowAuthModal(true)}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Get Started
              </Button>
            </div>
          </div>
        </header>

        {/* Hero Section */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center space-y-8">
            <div className="space-y-4">
              <h2 className="text-5xl md:text-6xl font-bold text-gray-900 leading-tight">
                Organize Your
                <span className="block bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Certificates
                </span>
              </h2>
              <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
                Keep track of all your professional certificates, courses, and achievements in one beautiful, organized place.
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button 
                onClick={() => {setAuthMode('register'); setShowAuthModal(true);}}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium px-8 py-3 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200 text-lg"
              >
                Start Organizing
              </Button>
              <Button 
                variant="outline" 
                onClick={() => {setAuthMode('login'); setShowAuthModal(true);}}
                className="border-2 border-indigo-200 hover:border-indigo-300 text-indigo-600 hover:bg-indigo-50 font-medium px-8 py-3 rounded-xl transition-all duration-200 text-lg"
              >
                Sign In
              </Button>
            </div>
          </div>

          {/* Features Grid */}
          <div className="mt-20 grid md:grid-cols-3 gap-8">
            <Card className="bg-white/60 backdrop-blur-sm border-white/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto p-3 bg-gradient-to-r from-blue-100 to-indigo-100 rounded-xl w-fit mb-4">
                  <BookOpen className="h-8 w-8 text-indigo-600" />
                </div>
                <CardTitle className="text-xl font-semibold text-gray-900">Course Certificates</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center leading-relaxed">
                  Store all your online course certificates from platforms like Coursera, Udemy, and more.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/60 backdrop-blur-sm border-white/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto p-3 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl w-fit mb-4">
                  <Building className="h-8 w-8 text-purple-600" />
                </div>
                <CardTitle className="text-xl font-semibold text-gray-900">Professional Certs</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center leading-relaxed">
                  Organize industry certifications, licenses, and professional credentials.
                </p>
              </CardContent>
            </Card>

            <Card className="bg-white/60 backdrop-blur-sm border-white/20 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto p-3 bg-gradient-to-r from-green-100 to-emerald-100 rounded-xl w-fit mb-4">
                  <CalendarIconLucide className="h-8 w-8 text-emerald-600" />
                </div>
                <CardTitle className="text-xl font-semibold text-gray-900">Track Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600 text-center leading-relaxed">
                  Keep track of start dates, completion dates, and renewal reminders.
                </p>
              </CardContent>
            </Card>
          </div>
        </main>

        {/* Auth Modal */}
        <Dialog open={showAuthModal} onOpenChange={setShowAuthModal}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-center">
                {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
              </DialogTitle>
              <DialogDescription className="text-center text-gray-600">
                {authMode === 'login' 
                  ? 'Sign in to access your certificates' 
                  : 'Sign up to start organizing your certificates'
                }
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleAuth} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={authForm.email}
                  onChange={(e) => setAuthForm({...authForm, email: e.target.value})}
                  placeholder="your@email.com"
                  required
                  className="rounded-lg"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={authForm.password}
                  onChange={(e) => setAuthForm({...authForm, password: e.target.value})}
                  placeholder="••••••••"
                  required
                  className="rounded-lg"
                />
              </div>
              
              <Button 
                type="submit" 
                className="w-full bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium py-2 rounded-lg"
              >
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </Button>
            </form>
            
            <div className="text-center text-sm text-gray-600">
              {authMode === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="text-indigo-600 hover:text-indigo-500 font-medium"
              >
                {authMode === 'login' ? 'Sign up' : 'Sign in'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white/70 backdrop-blur-md border-b border-white/20 shadow-sm sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl">
                <Award className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                CertManager
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-gray-600">
                <User className="h-4 w-4" />
                <span className="text-sm font-medium">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-800"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-3xl font-bold text-gray-900">My Certificates</h2>
            <p className="text-gray-600 mt-1">Manage and organize your professional achievements</p>
          </div>
          
          <Button
            onClick={() => setShowCertModal(true)}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-xl shadow-lg hover:shadow-xl transition-all duration-200"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Certificate
          </Button>
        </div>

        {/* Certificates Grid */}
        {certificates.length === 0 ? (
          <Card className="bg-white/60 backdrop-blur-sm border-white/20 shadow-lg">
            <CardContent className="text-center py-16">
              <div className="mx-auto p-4 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full w-fit mb-6">
                <Award className="h-12 w-12 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No certificates yet</h3>
              <p className="text-gray-600 mb-6">Add your first certificate to get started organizing your achievements.</p>
              <Button
                onClick={() => setShowCertModal(true)}
                className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white font-medium px-6 py-2 rounded-xl"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Your First Certificate
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.map((cert) => (
              <Card key={cert.id} className="bg-white/70 backdrop-blur-sm border-white/20 shadow-lg hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-lg font-semibold text-gray-900 mb-1">
                        {cert.name}
                      </CardTitle>
                      <CardDescription className="text-gray-600">
                        {cert.organization}
                      </CardDescription>
                    </div>
                    <div className="flex space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditModal(cert)}
                        className="h-8 w-8 p-0 hover:bg-indigo-100"
                      >
                        <Edit className="h-4 w-4 text-indigo-600" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(cert.id)}
                        className="h-8 w-8 p-0 hover:bg-red-100"
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <div className="flex items-center text-sm text-gray-600">
                      <BookOpen className="h-4 w-4 mr-2 text-indigo-500" />
                      {cert.course_name}
                    </div>
                    
                    {cert.category && (
                      <Badge variant="secondary" className="bg-indigo-100 text-indigo-700 hover:bg-indigo-200">
                        {cert.category}
                      </Badge>
                    )}
                    
                    {cert.completion_status && (
                      <Badge 
                        variant={cert.completion_status === 'completed' ? 'default' : 'secondary'}
                        className={cert.completion_status === 'completed' 
                          ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                          : 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                        }
                      >
                        {cert.completion_status}
                      </Badge>
                    )}
                  </div>
                  
                  {cert.description && (
                    <p className="text-sm text-gray-600 leading-relaxed">
                      {cert.description}
                    </p>
                  )}
                  
                  <div className="space-y-1 text-xs text-gray-500">
                    {cert.issue_date && (
                      <div className="flex items-center">
                        <CalendarIcon className="h-3 w-3 mr-1" />
                        Issued: {format(new Date(cert.issue_date), 'MMM dd, yyyy')}
                      </div>
                    )}
                    {cert.start_date && cert.end_date && (
                      <div className="flex items-center">
                        <Clock className="h-3 w-3 mr-1" />
                        {format(new Date(cert.start_date), 'MMM yyyy')} - {format(new Date(cert.end_date), 'MMM yyyy')}
                      </div>
                    )}
                  </div>
                  
                  {cert.certificate_url && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(cert.certificate_url, '_blank')}
                      className="w-full mt-3 border-indigo-200 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300"
                    >
                      <ExternalLink className="h-4 w-4 mr-2" />
                      View Certificate
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Certificate Modal */}
        <Dialog open={showCertModal} onOpenChange={setShowCertModal}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold">
                {editingCert ? 'Edit Certificate' : 'Add New Certificate'}
              </DialogTitle>
              <DialogDescription>
                {editingCert ? 'Update certificate information' : 'Add a new certificate to your collection'}
              </DialogDescription>
            </DialogHeader>
            
            <form onSubmit={handleCertSubmit} className="space-y-6">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Certificate Name *</Label>
                  <Input
                    id="name"
                    value={certForm.name}
                    onChange={(e) => setCertForm({...certForm, name: e.target.value})}
                    placeholder="e.g., Advanced React Development"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="organization">Organization *</Label>
                  <Input
                    id="organization"
                    value={certForm.organization}
                    onChange={(e) => setCertForm({...certForm, organization: e.target.value})}
                    placeholder="e.g., Coursera, Google, Microsoft"
                    required
                  />
                </div>
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="course_name">Course Name *</Label>
                  <Input
                    id="course_name"
                    value={certForm.course_name}
                    onChange={(e) => setCertForm({...certForm, course_name: e.target.value})}
                    placeholder="e.g., React - The Complete Guide"
                    required
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="certificate_id">Certificate ID</Label>
                  <Input
                    id="certificate_id"
                    value={certForm.certificate_id}
                    onChange={(e) => setCertForm({...certForm, certificate_id: e.target.value})}
                    placeholder="e.g., ABC123XYZ"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="certificate_url">Certificate URL</Label>
                <Input
                  id="certificate_url"
                  type="url"
                  value={certForm.certificate_url}
                  onChange={(e) => setCertForm({...certForm, certificate_url: e.target.value})}
                  placeholder="https://example.com/certificate"
                />
              </div>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={certForm.category}
                    onValueChange={(value) => setCertForm({...certForm, category: value})}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="programming">Programming</SelectItem>
                      <SelectItem value="design">Design</SelectItem>
                      <SelectItem value="marketing">Marketing</SelectItem>
                      <SelectItem value="business">Business</SelectItem>
                      <SelectItem value="data-science">Data Science</SelectItem>
                      <SelectItem value="cloud">Cloud Computing</SelectItem>
                      <SelectItem value="security">Security</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="completion_status">Status</Label>
                  <Select
                    value={certForm.completion_status}
                    onValueChange={(value) => setCertForm({...certForm, completion_status: value})}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="grid md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Start Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {certForm.start_date ? format(certForm.start_date, 'PPP') : 'Pick date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={certForm.start_date}
                        onSelect={(date) => setCertForm({...certForm, start_date: date})}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label>End Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {certForm.end_date ? format(certForm.end_date, 'PPP') : 'Pick date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={certForm.end_date}
                        onSelect={(date) => setCertForm({...certForm, end_date: date})}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <Label>Issue Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className="w-full justify-start text-left font-normal"
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {certForm.issue_date ? format(certForm.issue_date, 'PPP') : 'Pick date'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={certForm.issue_date}
                        onSelect={(date) => setCertForm({...certForm, issue_date: date})}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={certForm.description}
                  onChange={(e) => setCertForm({...certForm, description: e.target.value})}
                  placeholder="Brief description of what you learned or achieved..."
                  rows={3}
                />
              </div>
              
              <div className="flex justify-end space-x-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowCertModal(false);
                    setEditingCert(null);
                    setCertForm({
                      name: '',
                      organization: '',
                      course_name: '',
                      certificate_url: '',
                      certificate_id: '',
                      description: '',
                      category: '',
                      completion_status: 'completed',
                      start_date: null,
                      end_date: null,
                      issue_date: null
                    });
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white"
                >
                  {editingCert ? 'Update Certificate' : 'Add Certificate'}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}

export default App;