import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import Layout from '../../components/Layout.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { RiLockPasswordFill, RiLockUnlockFill, RiCupFill, RiShieldUserFill, RiUser3Fill, RiKey2Fill } from 'react-icons/ri';
import { FaUtensils } from 'react-icons/fa';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [focused, setFocused] = useState(null);
    const { login } = useAuth();
    const navigate = useNavigate();
    const { isDark } = useTheme();
    const [width, setWidth] = useState(window.innerWidth);

    useEffect(() => {
        const handleResize = () => setWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    // Reset form state on mount to ensure fresh login page
    useEffect(() => {
        setUsername('');
        setPassword('');
        setError('');
        setLoading(false);
        setFocused(null);
    }, []);

    const isMobile = width < 768;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        const result = await login(username, password);

        if (result.success) {
            if (result.user.role === 'admin') {
                navigate('/admin/dashboard');
            } else {
                if (!result.user.unit_id) {
                    setError('You are not assigned to a unit. Please contact administrator.');
                } else {
                    navigate('/kiosk/products');
                }
            }
        } else {
            setError(result.error);
        }

        setLoading(false);
    };

    const styles = {
        page: {
            display: 'flex',
            minHeight: '100vh',
            fontFamily: "'Inter', 'Poppins', sans-serif",
            justifyContent: 'center',
            alignItems: 'center',
            backgroundImage: 'url("/coffee_bg.png")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundAttachment: 'fixed', // Parallax-like effect
            padding: isMobile ? '20px' : '40px',
            position: 'relative',
            overflowX: 'hidden',
        },
        overlay: {
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'radial-gradient(circle at center, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.4) 100%)',
            zIndex: 0,
        },
        container: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            width: '100%',
            maxWidth: '450px',
            gap: '20px',
            zIndex: 1,
            padding: '20px 0',
            animation: 'slideUp 1s cubic-bezier(0.2, 0.8, 0.2, 1)',
        },
        heroSection: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            gap: '10px',
            padding: '20px',
            animation: 'float 4s ease-in-out infinite',
            width: '100%',
        },
        heroIcon: {
            fontSize: isMobile ? '70px' : '90px',
            color: '#d97706',
            background: 'rgba(255, 255, 255, 0.6)',
            padding: '25px',
            borderRadius: '50%',
            boxShadow: '0 15px 40px rgba(0,0,0,0.1)',
            backdropFilter: 'blur(10px)',
            border: '2px solid rgba(217, 119, 6, 0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: '10px',
        },
        heroText: {
            color: '#3e2723',
            textShadow: 'none',
        },
        leftTitle: {
            fontSize: '38px',
            fontWeight: '900',
            letterSpacing: '-1px',
            margin: 0,
            textTransform: 'uppercase',
        },
        leftText: {
            fontSize: '18px',
            fontWeight: '600',
            opacity: 0.9,
            fontStyle: 'italic',
        },
        card: {
            width: '100%',
            borderRadius: '45px',
            overflow: 'hidden',
            background: 'rgba(255, 255, 255, 0.3)',
            backdropFilter: 'blur(12px) saturate(140%)',
            border: '1px solid rgba(255, 255, 255, 0.4)',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.1)',
            padding: isMobile ? '30px 25px' : '40px 45px',
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
        },
        form: {
            width: '100%',
        },
        title: {
            textAlign: 'center',
            marginBottom: '40px',
            fontWeight: '800',
            color: '#3e2723',
            fontSize: '28px',
            letterSpacing: '1px',
            textTransform: 'uppercase',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '12px',
        },
        errorBox: {
            padding: '16px',
            borderRadius: '20px',
            background: 'rgba(239, 68, 68, 0.2)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            backdropFilter: 'blur(10px)',
            marginBottom: '25px',
            fontSize: '14px',
            color: '#fca5a5',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
        },
        inputBox: {
            marginBottom: '22px',
            position: 'relative',
        },
        roleSwitcher: {
            display: 'flex',
            justifyContent: 'center',
            gap: isMobile ? '20px' : '30px',
            marginBottom: '35px',
            width: '100%',
        },
        roleItem: {
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '8px',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
        },
        roleCircle: (roleName, isActive) => {
            let bgColor = 'rgba(255,255,255,0.1)';
            let iconColor = 'rgba(255,255,255,0.6)';
            let accentColor = '#fff';

            if (roleName === 'user') accentColor = '#a855f7';
            if (roleName === 'kitchen') accentColor = '#f97316';
            if (roleName === 'admin') accentColor = '#3b82f6';

            return {
                width: isMobile ? '65px' : '75px',
                height: isMobile ? '65px' : '75px',
                borderRadius: '50%',
                background: isActive ? accentColor : bgColor,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: isMobile ? '28px' : '32px',
                color: isActive ? '#fff' : iconColor,
                transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                border: isActive ? `4px solid rgba(255,255,255,0.3)` : '2px solid rgba(255,255,255,0.1)',
                boxShadow: isActive ? `0 0 25px ${accentColor}80` : 'none',
                transform: isActive ? 'scale(1.1)' : 'scale(1)',
            };
        },
        roleLabel: (isActive) => ({
            fontSize: '13px',
            fontWeight: '800',
            color: isActive ? '#fff' : '#3e2723',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            opacity: isActive ? 1 : 0.7,
        }),
        fieldIcon: {
            position: 'absolute',
            left: '22px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '22px',
            color: '#f59e0b',
            zIndex: 2,
            opacity: 0.8,
        },
        inputField: (name) => ({
            width: '100%',
            padding: '19px 24px',
            paddingLeft: '58px',
            paddingRight: name === 'password' ? '60px' : '24px',
            borderRadius: '24px',
            border: focused === name ? '2px solid #d97706' : '1px solid rgba(62, 39, 35, 0.2)',
            fontSize: '16px',
            outline: 'none',
            background: 'rgba(255, 255, 255, 0.6)',
            color: '#3e2723',
            transition: 'all 0.3s ease',
            fontWeight: '500',
            boxShadow: focused === name ? '0 0 20px rgba(217, 119, 6, 0.1)' : 'none',
            backdropFilter: 'blur(5px)',
        }),
        lockIcon: {
            position: 'absolute',
            right: '25px',
            top: '50%',
            transform: 'translateY(-50%)',
            fontSize: '22px',
            color: '#f59e0b',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            opacity: 0.9,
        },
        mainButton: {
            width: '100%',
            padding: '22px 0',
            borderRadius: '24px',
            border: 'none',
            background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
            color: '#fff',
            fontSize: '18px',
            fontWeight: '900',
            cursor: 'pointer',
            boxShadow: '0 15px 35px rgba(217, 119, 6, 0.4)',
            transition: 'all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
            outline: 'none',
            marginTop: '10px',
            textTransform: 'uppercase',
            letterSpacing: '2px',
        },
        footerSection: {
            marginTop: '35px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '15px',
        },
        footerText: {
            fontSize: '14px',
            color: '#3e2723',
            fontWeight: '600',
            opacity: 0.8,
        },
        footerLink: {
            color: '#d97706',
            fontWeight: '800',
            cursor: 'pointer',
            textDecoration: 'underline',
            transition: 'all 0.3s ease',
        },
        adminPortalBtn: {
            marginTop: '10px',
            padding: '12px 28px',
            borderRadius: '30px',
            border: '2px solid rgba(62, 39, 35, 0.2)',
            background: 'rgba(255,255,255,0.4)',
            backdropFilter: 'blur(10px)',
            color: '#3e2723',
            fontSize: '14px',
            fontWeight: '700',
            cursor: 'pointer',
            transition: 'all 0.3s ease',
            textTransform: 'uppercase',
            letterSpacing: '1px',
        }
    };

    return (
        <div style={styles.page}>
            <div style={styles.overlay} />

            <div style={styles.container}>
                {/* Hero Section */}
                <div style={styles.heroSection}>
                    <div style={styles.heroIcon}>
                        <RiCupFill />
                    </div>
                    <div style={styles.heroText}>
                        <h1 style={styles.leftTitle}>Hello, Welcome!</h1>
                        <p style={styles.leftText}>Login to your account?</p>
                    </div>
                </div>

                {/* Login Card */}
                <div style={styles.card}>
                    {/* Role Switcher */}
                    <div style={styles.roleSwitcher}>
                        <div style={styles.roleItem} onClick={() => navigate('/login')}>
                            <div style={styles.roleCircle('user', true)}>
                                <RiUser3Fill />
                            </div>
                            <span style={styles.roleLabel(true)}>User</span>
                        </div>
                        <div style={styles.roleItem} onClick={() => navigate('/kitchen/login')}>
                            <div style={styles.roleCircle('kitchen', false)}>
                                <FaUtensils />
                            </div>
                            <span style={styles.roleLabel(false)}>Kitchen</span>
                        </div>
                        <div style={styles.roleItem} onClick={() => navigate('/admin/login')}>
                            <div style={styles.roleCircle('admin', false)}>
                                <RiKey2Fill />
                            </div>
                            <span style={styles.roleLabel(false)}>Admin</span>
                        </div>
                    </div>

                    <form onSubmit={handleSubmit} style={styles.form}>
                        <h2 style={styles.title}>
                            KIOSK LOGIN
                        </h2>

                        {error && (
                            <div style={styles.errorBox}>
                                <RiLockPasswordFill size={20} />
                                {error}
                            </div>
                        )}

                        <div style={styles.inputBox}>
                            <span style={styles.fieldIcon}>
                                <RiUser3Fill />
                            </span>
                            <input
                                type="text"
                                placeholder="Username"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                style={styles.inputField('username')}
                                onFocus={() => setFocused('username')}
                                onBlur={() => setFocused(null)}
                                required
                                autoComplete="username"
                            />
                        </div>

                        <div style={styles.inputBox}>
                            <span style={styles.fieldIcon}>
                                <RiLockPasswordFill />
                            </span>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                style={styles.inputField('password')}
                                onFocus={() => setFocused('password')}
                                onBlur={() => setFocused(null)}
                                required
                                autoComplete="current-password"
                            />
                            <span
                                style={styles.lockIcon}
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                {showPassword ? <RiLockUnlockFill /> : <RiLockPasswordFill />}
                            </span>
                        </div>

                        <button
                            type="submit"
                            style={{
                                ...styles.mainButton,
                                opacity: loading ? 0.7 : 1,
                            }}
                            disabled={loading}
                        >
                            {loading ? 'Logging in...' : 'Login'}
                        </button>

                        <div style={styles.footerSection}>
                            <p style={styles.footerText}>
                                Don't have an account?
                                <span style={styles.footerLink}> Contact Admin</span>
                            </p>

                            <button
                                type="button"
                                style={styles.adminPortalBtn}
                                onClick={() => navigate('/admin/login')}
                            >
                                Back to Admin
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-20px); }
                }
                @keyframes slideUp {
                    from { opacity: 0; transform: translateY(50px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                input::placeholder {
                    color: rgba(255, 255, 255, 0.4);
                }
            `}} />
        </div>
    );
};

export default Login;
