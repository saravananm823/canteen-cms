import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../config/api.js'; // Ensure correct import path
import { FaCheckCircle, FaTimesCircle, FaReceipt, FaSpinner } from 'react-icons/fa';

const VerifyBill = () => {
    const { token } = useParams();
    const [status, setStatus] = useState('loading'); // loading, success, error
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const hasFetched = useRef(false);

    useEffect(() => {
        if (!token || hasFetched.current) return;
        hasFetched.current = true;

        const verifyToken = async () => {
            try {
                // Call the scan-qr endpoint
                // Note: The endpoint returns 400 if already scanned (is_used=true)
                const res = await api.post('/orders/scan-qr', { token });
                setData(res.data);
                setStatus('success');
            } catch (err) {
                console.error("Verification failed:", err);
                const errData = err.response?.data;

                if (errData?.error === 'Already Scanned') {
                    setError(`This QR Code has already been used on ${new Date(errData.scanned_at).toLocaleString('en-IN')}`);
                    setData({ order_code: errData.order_code }); // Show order code if available
                    setStatus('used');
                } else {
                    setError(errData?.error || 'Invalid QR Code or Usage Limit Reached');
                    setStatus('error');
                }
            }
        };

        verifyToken();
    }, [token]);

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
            <div className="w-full max-w-md bg-white rounded-3xl shadow-xl overflow-hidden border border-slate-200">
                {/* Header */}
                <div className="bg-slate-900 text-white p-6 text-center">
                    <h1 className="text-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2">
                        <FaReceipt /> Digital Receipt
                    </h1>
                </div>

                {/* Content */}
                <div className="p-8 text-center">
                    {status === 'loading' && (
                        <div className="py-12">
                            <FaSpinner className="animate-spin text-4xl text-primary mx-auto mb-4" />
                            <p className="text-slate-500 font-medium">Verifying Bill...</p>
                        </div>
                    )}

                    {status === 'success' && data && (
                        <div className="animate-in fade-in zoom-in duration-300">
                            <div className="mx-auto w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mb-6">
                                <FaCheckCircle className="text-5xl text-emerald-500" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2">Valid Bill</h2>
                            <p className="text-emerald-600 font-bold bg-emerald-50 inline-block px-4 py-1 rounded-full text-sm mb-6">
                                Successfully Redeemed
                            </p>

                            <div className="bg-slate-50 rounded-xl p-4 text-left space-y-3 border border-slate-100">
                                <div className="flex justify-between border-b border-slate-200 pb-2">
                                    <span className="text-xs font-bold text-slate-400 uppercase">Order Ref</span>
                                    <span className="font-mono font-bold text-slate-800">{data.details.order_code}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-200 pb-2">
                                    <span className="text-xs font-bold text-slate-400 uppercase">Unit</span>
                                    <span className="font-bold text-slate-800">{data.details.unit_name}</span>
                                </div>
                                <div className="flex justify-between border-b border-slate-200 pb-2">
                                    <span className="text-xs font-bold text-slate-400 uppercase">Date</span>
                                    <span className="font-bold text-slate-800">{new Date(data.details.bill_date).toLocaleDateString()}</span>
                                </div>

                                <div className="pt-2">
                                    <p className="text-xs font-bold text-slate-400 uppercase mb-2">Items</p>
                                    <ul className="space-y-1">
                                        {data.details.items.map((item, idx) => (
                                            <li key={idx} className="flex justify-between text-sm">
                                                <span className="text-slate-700">{item.name} <span className="text-xs text-slate-400">x{item.quantity}</span></span>
                                                <span className="font-bold">₹{item.price * item.quantity}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        </div>
                    )}

                    {status === 'used' && (
                        <div className="animate-in fade-in zoom-in duration-300">
                            <div className="mx-auto w-20 h-20 bg-amber-100 rounded-full flex items-center justify-center mb-6">
                                <FaTimesCircle className="text-5xl text-amber-500" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2">Already Used</h2>
                            <p className="text-slate-500 text-sm mb-6 max-w-[250px] mx-auto leading-relaxed">
                                {error}
                            </p>
                            {data?.order_code && (
                                <p className="font-mono font-bold bg-slate-100 py-2 rounded text-slate-600">
                                    Ref: {data.order_code}
                                </p>
                            )}
                        </div>
                    )}

                    {status === 'error' && (
                        <div className="animate-in fade-in zoom-in duration-300">
                            <div className="mx-auto w-20 h-20 bg-rose-100 rounded-full flex items-center justify-center mb-6">
                                <FaTimesCircle className="text-5xl text-rose-500" />
                            </div>
                            <h2 className="text-2xl font-black text-slate-900 mb-2">Invalid Code</h2>
                            <p className="text-slate-500 text-sm mb-6">
                                {error}
                            </p>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="bg-slate-50 p-4 text-center border-t text-xs text-slate-400 uppercase font-bold tracking-wider">
                    Powered by CMS
                </div>
            </div>
        </div>
    );
};

export default VerifyBill;
