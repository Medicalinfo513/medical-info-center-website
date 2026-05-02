import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, Building2, Smartphone, CheckCircle, 
  ArrowLeft, Copy, Check, Info, QrCode, ShieldCheck, 
  AlertCircle, History, Receipt
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import Header from '../components/Header';
import Meta from '../components/Meta';

const CheckoutPage = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [appointment, setAppointment] = useState(null);
  const [settings, setSettings] = useState({});
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' or 'bank'
  const [transactionId, setTransactionId] = useState('');
  const [copied, setCopied] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch Appointment
        const { data: aptData, error: aptError } = await supabase
          .from('appointments')
          .select('*, branches(branch_name)')
          .eq('booking_id', bookingId)
          .single();

        if (aptError) throw aptError;
        setAppointment(aptData);

        // Fetch Payment Settings
        const { data: settingsData, error: settingsError } = await supabase
          .from('settings')
          .select('*')
          .in('key', [
            'payment_upi_id', 
            'payment_qr_url', 
            'payment_bank_name', 
            'payment_bank_ac_no', 
            'payment_bank_ifsc', 
            'payment_bank_holder'
          ]);

        if (settingsError) throw settingsError;
        
        const mappedSettings = {};
        settingsData.forEach(s => mappedSettings[s.key] = s.value);
        setSettings(mappedSettings);

      } catch (err) {
        console.error('Error fetching checkout data:', err);
        // navigate('/appointment');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [bookingId, navigate]);

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    setCopied(type);
    setTimeout(() => setCopied(''), 2000);
  };

  const handleConfirm = async () => {
    if (paymentMethod === 'upi' && !transactionId.trim()) {
      alert('Please enter your UPI Transaction ID');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('appointments')
        .update({
          payment_status: 'Verifying',
          medical_concern: (appointment.medical_concern || '') + '\n\n[TRANSACTION ID: ' + (paymentMethod === 'upi' ? transactionId : 'BANK_TRANSFER') + ']'
        })
        .eq('booking_id', bookingId);

      if (error) throw error;
      setSuccess(true);
      
      // Auto-redirect to home after 5 seconds
      setTimeout(() => {
        navigate('/');
      }, 5000);

    } catch (err) {
      console.error('Error confirming payment:', err);
      alert('Failed to submit. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!appointment) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-6 text-center">
        <div>
          <AlertCircle size={48} className="mx-auto text-rose-500 mb-4" />
          <h1 className="text-2xl font-black text-slate-900 mb-2">Booking Not Found</h1>
          <p className="text-slate-500 mb-6">We couldn't find the booking details for ID: {bookingId}</p>
          <button onClick={() => navigate('/appointment')} className="px-8 py-3 bg-primary-500 text-white rounded-2xl font-black">Go Back</button>
        </div>
      </div>
    );
  }

  const isDomestic = appointment.country === 'India';
  const amount = isDomestic ? `₹${appointment.advance_paid}` : `$${appointment.advance_paid}`;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Meta title="Secure Checkout | Medical Information Center" />
      <Header />
      
      <main className="flex-grow flex items-center justify-center p-6 md:p-12">
        <div className="max-w-xl w-full">
          
          <AnimatePresence mode="wait">
            {!success ? (
              <motion.div 
                key="checkout-form"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-[48px] border border-slate-200 shadow-2xl shadow-slate-200/50 overflow-hidden"
              >
                {/* Header Section */}
                <div className="bg-slate-900 p-8 md:p-10 text-white relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
                  <div className="relative z-10">
                    <div className="flex items-center justify-between pt-6 mb-8">
                       <button onClick={() => navigate(-1)} className="p-2 bg-white/10 rounded-xl hover:bg-white/20 transition-colors">
                         <ArrowLeft size={20} />
                       </button>
                       <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/50">Secure Checkout</span>
                    </div>
                    <div className="text-center">
                      <p className="text-[10px] font-black uppercase tracking-widest text-primary-400 mb-2">Advance Booking Fee</p>
                      <h1 className="text-5xl font-black mb-1">{amount}</h1>
                      <div className="flex items-center justify-center gap-2 text-white/50 text-xs font-bold mt-4">
                        <History size={14} />
                        <span>Booking ID: {appointment.booking_id}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Payment Content */}
                <div className="p-8 md:p-10">
                  
                  {isDomestic ? (
                    <div className="space-y-8">
                      {/* Payment Toggle */}
                      <div className="flex p-1.5 bg-slate-100 rounded-[24px] border border-slate-200/50">
                        <button 
                          onClick={() => setPaymentMethod('upi')}
                          className={`flex-1 py-3.5 rounded-[20px] text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${paymentMethod === 'upi' ? 'bg-white text-slate-900 shadow-xl shadow-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                          <Smartphone size={16} /> UPI Transfer
                        </button>
                        <button 
                          onClick={() => setPaymentMethod('bank')}
                          className={`flex-1 py-3.5 rounded-[20px] text-[11px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${paymentMethod === 'bank' ? 'bg-white text-slate-900 shadow-xl shadow-slate-200/50' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                          <Building2 size={16} /> Bank Details
                        </button>
                      </div>

                      {paymentMethod === 'upi' ? (
                        <motion.div 
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="space-y-8"
                        >
                          <div className="bg-primary-50/50 rounded-[32px] p-6 border border-primary-100/50 text-center">
                            <p className="text-xs font-bold text-slate-600 mb-4 px-4 leading-relaxed">
                              Pay the exact amount on this UPI ID or scan the QR code to proceed.
                            </p>
                            
                            <div className="relative group cursor-pointer inline-block mb-6" onClick={() => handleCopy(settings.payment_upi_id, 'upi')}>
                              <div className="px-6 py-3 bg-white rounded-2xl border border-primary-100 shadow-sm flex items-center gap-3">
                                <span className="text-sm font-black text-slate-800">{settings.payment_upi_id || 'mic@upi'}</span>
                                {copied === 'upi' ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} className="text-slate-300 group-hover:text-primary-500 transition-colors" />}
                              </div>
                              {copied === 'upi' && <span className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[9px] font-black text-emerald-600 uppercase">Copied!</span>}
                            </div>

                            {settings.payment_qr_url && (
                              <div className="mx-auto w-48 h-48 bg-white p-4 rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 mb-2">
                                <img src={settings.payment_qr_url} alt="Payment QR" className="w-full h-full object-contain" />
                              </div>
                            )}
                          </div>

                          <div className="space-y-4">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">UPI Transaction ID (Mandatory)</label>
                            <div className="relative">
                              <div className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300">
                                <Receipt size={18} />
                              </div>
                              <input 
                                type="text"
                                placeholder="12-digit transaction ID"
                                value={transactionId}
                                onChange={(e) => setTransactionId(e.target.value)}
                                className="w-full pl-14 pr-5 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-4 focus:ring-primary-100/30 focus:bg-white transition font-bold text-slate-700"
                              />
                            </div>
                            <p className="text-[10px] text-slate-400 italic px-2 flex items-center gap-2">
                              <Info size={12} /> Find this in your payment app history
                            </p>
                          </div>
                        </motion.div>
                      ) : (
                        <motion.div 
                          initial={{ opacity: 0, x: 20 }}
                          animate={{ opacity: 1, x: 0 }}
                          className="space-y-6"
                        >
                          {[
                            { label: 'Account Holder', value: settings.payment_bank_holder, key: 'holder' },
                            { label: 'Account Number', value: settings.payment_bank_ac_no, key: 'ac_no' },
                            { label: 'IFSC Code', value: settings.payment_bank_ifsc, key: 'ifsc' },
                            { label: 'Bank Name', value: settings.payment_bank_name, key: 'bank' }
                          ].map((item) => (
                            <div key={item.key} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 group">
                              <div>
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{item.label}</p>
                                <p className="text-sm font-black text-slate-800">{item.value || 'N/A'}</p>
                              </div>
                              <button 
                                onClick={() => handleCopy(item.value, item.key)}
                                className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-primary-500 hover:border-primary-200 transition-all shadow-sm"
                              >
                                {copied === item.key ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                              </button>
                            </div>
                          ))}
                        </motion.div>
                      )}
                    </div>
                  ) : (
                    /* International - Bank Details Only */
                    <div className="space-y-6">
                      <div className="flex items-center gap-4 mb-8 p-4 bg-indigo-50 rounded-2xl border border-indigo-100/50">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center text-white shadow-lg">
                           <Globe size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-black text-indigo-900">Swift/International Transfer</p>
                          <p className="text-[10px] text-indigo-600 font-bold">Transfer funds to our global correspondent bank</p>
                        </div>
                      </div>

                      {[
                        { label: 'Account Holder', value: settings.payment_bank_holder, key: 'holder' },
                        { label: 'Account Number', value: settings.payment_bank_ac_no, key: 'ac_no' },
                        { label: 'IFSC / SWIFT', value: settings.payment_bank_ifsc, key: 'ifsc' },
                        { label: 'Bank Name', value: settings.payment_bank_name, key: 'bank' }
                      ].map((item) => (
                        <div key={item.key} className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100 group">
                          <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{item.label}</p>
                            <p className="text-sm font-black text-slate-800">{item.value || 'N/A'}</p>
                          </div>
                          <button 
                            onClick={() => handleCopy(item.value, item.key)}
                            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-400 hover:text-primary-500 hover:border-primary-200 transition-all shadow-sm"
                          >
                            {copied === item.key ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <button 
                    onClick={handleConfirm}
                    disabled={submitting}
                    className="w-full mt-10 py-5 bg-slate-900 text-white rounded-[24px] font-black text-[13px] uppercase tracking-[0.2em] shadow-xl shadow-slate-900/10 hover:bg-primary-600 hover:shadow-primary-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-50"
                  >
                    {submitting ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    ) : (
                      <>
                        <ShieldCheck size={20} />
                        Confirm & Submit Payment
                      </>
                    )}
                  </button>

                  <p className="mt-8 text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-loose max-w-[80%] mx-auto">
                    By clicking confirm, you agree that you have made the payment. Our team will verify and confirm your booking within 24 hours.
                  </p>
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-[48px] border border-slate-200 shadow-2xl p-12 text-center"
              >
                <div className="w-24 h-24 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-8 shadow-inner shadow-emerald-500/10 border-4 border-white ring-8 ring-emerald-50/50">
                  <CheckCircle size={48} strokeWidth={2.5} />
                </div>
                <h2 className="text-3xl font-black text-slate-900 mb-4">Payment Submitted!</h2>
                <p className="text-slate-500 font-bold mb-10 leading-relaxed">
                  Your payment details have been sent for verification. <br className="hidden md:block" />
                  It takes 24-48 hrs to approve the application.
                </p>
                <div className="bg-slate-50 rounded-3xl p-6 border border-slate-100 mb-10">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Booking Reference</p>
                  <p className="text-lg font-black text-slate-800">{appointment.booking_id}</p>
                </div>
                <button 
                  onClick={() => navigate('/')}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-800 transition-all"
                >
                  Return to Home
                </button>
                <p className="mt-6 text-[10px] text-slate-400 font-bold">Redirecting automatically in 5 seconds...</p>
              </motion.div>
            )}
          </AnimatePresence>

        </div>
      </main>
    </div>
  );
};

export default CheckoutPage;
