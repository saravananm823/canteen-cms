// import { useState, useEffect, useCallback } from 'react';
// import api from '../../config/api.js';
// import Layout from '../../components/Layout.jsx';
// import AdminNavbar from '../../components/AdminNavbar.jsx';
// import Loading from '../../components/Loading.jsx';
// import { FaPlus, FaUserShield, FaUser } from 'react-icons/fa';
// import { useTheme } from '../../context/ThemeContext.jsx';
// import '../admin/user.css';

// const Users = () => {
//   const [users, setUsers] = useState([]);
//   const [units, setUnits] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [showModal, setShowModal] = useState(false);
//   const [editingUser, setEditingUser] = useState(null);
//   const [openMenuId, setOpenMenuId] = useState(null);

//   const [formData, setFormData] = useState({
//     username: '',
//     password: '',
//     role: 'user',
//     unit_id: ''
//   });

//   const { isDark } = useTheme();

//   const fetchUsers = useCallback(async () => {
//     try {
//       setLoading(true);
//       const res = await api.get('/users');
//       setUsers(res.data);
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   const fetchUnits = useCallback(async () => {
//     const res = await api.get('/units');
//     setUnits(res.data);
//   }, []);

//   useEffect(() => {
//     fetchUsers();
//     fetchUnits();
//   }, [fetchUsers, fetchUnits]);

//   const handleOpenModal = (user = null) => {
//     if (user) {
//       setEditingUser(user);
//       setFormData({
//         username: user.username,
//         password: '',
//         role: user.role,
//         unit_id: user.unit_id || ''
//       });
//     } else {
//       setEditingUser(null);
//       setFormData({
//         username: '',
//         password: '',
//         role: 'user',
//         unit_id: ''
//       });
//     }
//     setShowModal(true);
//   };

//   const handleCloseModal = () => {
//     setShowModal(false);
//     setEditingUser(null);
//   };

//   const handleSubmit = async (e) => {
//     e.preventDefault();

//     if (editingUser) {
//       const updateData = {
//         username: formData.username,
//         role: formData.role
//       };
//       if (formData.password) updateData.password = formData.password;
//       if (formData.role === 'user') updateData.unit_id = formData.unit_id;
//       await api.put(`/users/${editingUser.id}`, updateData);
//     } else {
//       if (!formData.password) return alert('Password required');
//       if (formData.role === 'user' && !formData.unit_id) return alert('Unit required');
//       await api.post('/users', formData);
//     }

//     handleCloseModal();
//     fetchUsers();
//   };

//   const handleDelete = async (id) => {
//     if (!confirm('Delete this user?')) return;
//     await api.delete(`/users/${id}`);
//     fetchUsers();
//   };

//   if (loading) {
//     return (
//       <Layout>
//         <Loading />
//       </Layout>
//     );
//   }

//   return (
//     <Layout showThemeToggle={false}>
//       <AdminNavbar>
//         <div
//           className={`min-h-screen transition-all duration-300 ${isDark
//             ? 'bg-gradient-to-br from-slate-900 via-[#0f172a] to-black text-white'
//             : 'bg-gradient-to-br from-amber-100 via-white to-slate-100 text-gray-900'
//             }`}
//         >
//           <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">

//             {/* HEADER */}
//             <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
//               <h1 className="text-2xl sm:text-3xl font-bold">Users</h1>

//               <button
//                 onClick={() => handleOpenModal()}
//                 className="flex items-center gap-2 px-5 py-3 rounded-xl
//                            !bg-[#fac639] text-slate-900 font-bold
//                            shadow-lg hover:!bg-[#e9b62f] transition
//                            w-full sm:w-auto"
//               >
//                 <FaPlus /> Add User
//               </button>
//             </div>

//             {/* USER CARDS */}
//             <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
//               {users.map((user) => (
//                 <div
//                   key={user.id}
//                   className={`relative rounded-xl p-6
//                     ${isDark
//                       ? 'bg-slate-900 text-white shadow-lg'
//                       : 'bg-white text-gray-900 border border-gray-200 shadow-sm'
//                     }`}
//                 >
//                   <div className="absolute top-4 right-4">
//                     <button
//                       onClick={() =>
//                         setOpenMenuId(openMenuId === user.id ? null : user.id)
//                       }
//                       className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100"
//                     >
//                       ⋮
//                     </button>

//                     {openMenuId === user.id && (
//                       <div className={`absolute right-0 mt-2 w-32 rounded-lg border shadow-lg z-10
//                         ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'}`}>
//                         <button
//                           onClick={() => {
//                             setOpenMenuId(null);
//                             handleOpenModal(user);
//                           }}
//                           className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
//                         >
//                           Edit
//                         </button>
//                         <button
//                           onClick={() => {
//                             setOpenMenuId(null);
//                             handleDelete(user.id);
//                           }}
//                           className="w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50"
//                         >
//                           Delete
//                         </button>
//                       </div>
//                     )}
//                   </div>

//                   <div className="flex justify-center mb-4">
//                     <div className="w-16 h-16 rounded-full bg-[#fac639]
//                                     flex items-center justify-center
//                                     text-slate-900 text-2xl font-bold">
//                       {user.username.charAt(0).toUpperCase()}
//                     </div>
//                   </div>

//                   <div className="text-center">
//                     <h2 className="text-lg font-semibold">{user.username}</h2>
//                     {user.role === 'admin' ? (
//                       <span className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-semibold bg-yellow-200 text-yellow-800">
//                         <FaUserShield /> ADMIN
//                       </span>
//                     ) : (
//                       <span className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">
//                         <FaUser /> USER
//                       </span>
//                     )}
//                   </div>

//                   <div className="mt-4 pt-4 border-t text-sm flex justify-between">
//                     <div>
//                       <p className="font-medium">Unit</p>
//                       <p>{user.unit ? user.unit.name : 'N/A'}</p>
//                     </div>
//                     <div className="text-right">
//                       <p className="font-medium">Joined</p>
//                       <p>{new Date(user.createdAt).toLocaleDateString('en-IN')}</p>
//                     </div>
//                   </div>
//                 </div>
//               ))}
//             </div>

//             {/* MODAL – FIXED, FORM PRESERVED */}
//             {showModal && (
//               <div className="fixed inset-0 bg-black/70 flex items-start sm:items-center justify-center z-50 p-4 overflow-y-auto">
//                 <div
//                   className={`w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl
//                   max-h-[90vh] overflow-y-auto
//                   ${isDark ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'}`}
//                 >

//                   {/* HEADER */}
//                   <div className="relative px-8 py-5 bg-[#fac639] text-slate-900">
//                     <div className="flex justify-between items-center">
//                       <div>
//                         <h2 className="text-2xl font-black uppercase tracking-tight">
//                           {editingUser ? 'Edit User' : 'New User'}
//                         </h2>
//                         <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">
//                           {editingUser ? 'Update user details and access' : 'Create login access for staff'}
//                         </p>
//                       </div>
//                       <button onClick={handleCloseModal} className="p-2 hover:bg-black/10 rounded-full">
//                         ✕
//                       </button>
//                     </div>
//                   </div>

//                   {/* FORM – YOUR ACTUAL FORM (UNCHANGED) */}
//                   <form onSubmit={handleSubmit} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
//                     {/* USERNAME */}
//                     <label className="block">
//                       <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
//                         Username
//                       </span>
//                       <input
//                         className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all
//                         ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
//                         value={formData.username}
//                         onChange={e => setFormData({ ...formData, username: e.target.value })}
//                         required
//                       />
//                     </label>

//                     {/* ROLE */}
//                     <label className="block">
//                       <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
//                         Role
//                       </span>
//                       <select
//                         className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all
//                         ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
//                         value={formData.role}
//                         onChange={e => setFormData({ ...formData, role: e.target.value })}
//                       >
//                         <option value="user" className={isDark ? 'bg-slate-900' : ''}>User</option>
//                         <option value="admin" className={isDark ? 'bg-slate-900' : ''}>Admin</option>
//                       </select>
//                     </label>

//                     {/* PASSWORD */}
//                     <label className="block">
//                       <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
//                         {editingUser ? 'Password (leave blank to keep current)' : 'Temporary Password'}
//                       </span>
//                       <input
//                         type="password"
//                         className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all
//                         ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
//                         value={formData.password}
//                         onChange={e => setFormData({ ...formData, password: e.target.value })}
//                         required={!editingUser}
//                       />
//                     </label>

//                     {/* UNIT */}
//                     {formData.role === 'user' && (
//                       <label className="block">
//                         <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
//                           Canteen Unit
//                         </span>
//                         <select
//                           className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all
//                           ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
//                           value={formData.unit_id}
//                           onChange={e => setFormData({ ...formData, unit_id: e.target.value })}
//                           required
//                         >
//                           <option value="" className={isDark ? 'bg-slate-900' : ''}>Select Unit</option>
//                           {units.map(unit => (
//                             <option key={unit.id} value={unit.id} className={isDark ? 'bg-slate-900' : ''}>
//                               {unit.name}
//                             </option>
//                           ))}
//                         </select>
//                       </label>
//                     )}

//                     {/* BUTTONS */}
//                     <div className="md:col-span-2 flex gap-4 pt-6">
//                       <button
//                         type="submit"
//                         className="flex-[2] py-4 rounded-xl !bg-[#fac639] text-slate-900 font-black uppercase"
//                       >
//                         {editingUser ? 'Update User' : 'Create User'}
//                       </button>
//                       <button
//                         type="button"
//                         onClick={handleCloseModal}
//                         className={`flex-1 py-4 rounded-xl font-bold transition-all ${isDark
//                           ? 'bg-slate-800 text-white hover:bg-slate-700'
//                           : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
//                           }`}
//                       >
//                         Cancel
//                       </button>
//                     </div>
//                   </form>

//                 </div>
//               </div>
//             )}

//           </div>
//         </div>
//       </AdminNavbar>
//     </Layout>
//   );
// };

// export default Users;

import { useState, useEffect, useCallback } from 'react';
import api from '../../config/api.js';
import Layout from '../../components/Layout.jsx';
import AdminNavbar from '../../components/AdminNavbar.jsx';
import Loading from '../../components/Loading.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { FaPlus, FaUserShield, FaUser, FaUsers, FaUserCog, FaExclamationTriangle, FaSyncAlt, FaTimes } from 'react-icons/fa';
import '../admin/user.css';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [openMenuId, setOpenMenuId] = useState(null);

  const [formData, setFormData] = useState({
    username: '',
    password: '',
    role: 'user',
    unit_id: ''
  });

  const { user: currentUser } = useAuth();
  const { isDark } = useTheme();

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.get('/users');
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Fetch users error:', err);
      setError('Failed to load users. Please check your connection.');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchUnits = useCallback(async () => {
    const res = await api.get('/units');
    setUnits(res.data);
  }, []);

  useEffect(() => {
    fetchUsers();
    fetchUnits();
  }, [fetchUsers, fetchUnits]);

  const handleOpenModal = (user = null) => {
    if (user) {
      setEditingUser(user);
      setFormData({
        username: user.username,
        password: '',
        role: user.role,
        unit_id: user.unit_id || ''
      });
    } else {
      setEditingUser(null);
      setFormData({
        username: '',
        password: '',
        role: 'user',
        unit_id: ''
      });
    }
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingUser(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingUser) {
        const updateData = {
          username: formData.username,
          role: formData.role
        };
        if (formData.password) updateData.password_hash = formData.password;

        if (formData.role === 'user') updateData.unit_id = formData.unit_id;
        await api.put(`/users/${editingUser.id}`, updateData);
      } else {
        if (!formData.password) return alert('Password required');
        if (formData.role === 'user' && !formData.unit_id) return alert('Unit required');
        await api.post('/users', formData);
      }

      handleCloseModal();
      fetchUsers();
    } catch (error) {
      console.error('Operation failed:', error);
      alert(error.response?.data?.error || 'Operation failed');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this user?')) return;
    await api.delete(`/users/${id}`);
    fetchUsers();
  };

  if (loading) {
    return (
      <Layout>
        <Loading />
      </Layout>
    );
  }

  if (error) {
    return (
      <Layout showThemeToggle={false}>
        <AdminNavbar>
          <div className={`min-h-[60vh] flex flex-col items-center justify-center p-6 ${isDark ? 'text-white' : 'text-slate-900'}`}>
            <FaExclamationTriangle size={48} className="text-rose-500 mb-4" />
            <h2 className="text-2xl font-bold mb-2">Something went wrong</h2>
            <p className="opacity-70 mb-6">{error}</p>
            <button
              onClick={fetchUsers}
              className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-slate-900 font-bold hover:scale-105 transition-all shadow-lg"
            >
              <FaSyncAlt /> Retry Loading
            </button>
          </div>
        </AdminNavbar>
      </Layout>
    );
  }

  return (
    <Layout showThemeToggle={false}>
      <AdminNavbar>
        <div className={`min-h-screen p-6 transition-all duration-300 ease-in-out ${isDark
          ? 'bg-gradient-to-br from-slate-900 via-[#0f172a] to-black text-white'
          : 'bg-gradient-to-br from-amber-100 via-white to-slate-100 text-gray-900'
          }`}>
          <div className="max-w-7xl mx-auto space-y-6">

            {/* HEADER */}
            <div className="flex justify-between items-center">
              <h1 className="text-3xl font-bold">Users</h1>

              {currentUser?.role === 'admin' && (
                <button
                  onClick={() => handleOpenModal()}
                  className="flex items-center gap-2 px-5 py-3 rounded-xl
                                !bg-[#fac639] text-slate-900 font-bold
                                shadow-lg shadow-primary/30
                                hover:!bg-[#e9b62f] hover:scale-105 transition"
                >
                  <FaPlus /> Add User
                </button>
              )}
            </div>

            {/* USER CARDS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {users.length === 0 ? (
                <div className={`col-span-full py-20 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed
                  ${isDark ? 'border-slate-800 bg-slate-900/40 text-slate-500' : 'border-slate-200 bg-white/50 text-slate-400'}`}>
                  <FaUsers size={48} className="mb-4 opacity-50" />
                  <p className="text-xl font-bold">No users found</p>
                  <p className="text-sm">Add your first user to get started</p>
                </div>
              ) : (
                users.map((user, index) => (
                  <div
                    key={user.id}
                    style={{ animationDelay: `${index * 80}ms` }}
                    className={`card-animate card-hover relative rounded-xl p-6
                      ${isDark
                        ? 'bg-slate-900 text-white shadow-lg shadow-black/30'
                        : 'bg-white text-gray-900 border border-gray-200 shadow-sm'
                      }`}
                  >
                    {/* MENU */}
                    {currentUser?.role === 'admin' && (
                      <div className="absolute top-4 right-4">
                        <button
                          onClick={() =>
                            setOpenMenuId(openMenuId === user.id ? null : user.id)
                          }
                          className={`w-8 h-8 flex items-center justify-center rounded-full
                            ${isDark ? 'hover:bg-slate-800' : 'hover:bg-gray-100'}`}
                        >
                          ⋮
                        </button>

                        {openMenuId === user.id && (
                          <div className={`absolute right-0 mt-2 w-32 rounded-lg border shadow-lg z-10
                            ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-gray-200'}`}>
                            <button
                              onClick={() => {
                                setOpenMenuId(null);
                                handleOpenModal(user);
                              }}
                              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => {
                                setOpenMenuId(null);
                                handleDelete(user.id);
                              }}
                              className="w-full px-4 py-2 text-left text-sm text-red-500 hover:bg-red-50"
                            >
                              Delete
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* AVATAR */}
                    <div className="flex justify-center mb-4">
                      <div className="w-16 h-16 rounded-full bg-gradient-to-br from-primary to-amber-400
                                      flex items-center justify-center
                                      text-slate-900 text-2xl font-bold
                                      shadow-md shadow-primary/40">
                        {user.username.charAt(0).toUpperCase()}
                      </div>
                    </div>

                    {/* INFO */}
                    <div className="text-center">
                      <h2 className="text-lg font-semibold">{user.username}</h2>

                      {user.role === 'admin' ? (
                        <span className="inline-flex items-center gap-2 mt-2
                                         px-3 py-1 rounded-full
                                         text-xs font-semibold
                                         bg-primary/20 text-yellow-700 dark:text-primary">
                          <FaUserShield /> ADMIN
                        </span>
                      ) : user.role === 'chef' ? (
                        <span className="inline-flex items-center gap-2 mt-2
                                         px-3 py-1 rounded-full
                                         text-xs font-semibold
                                         bg-emerald-100 text-emerald-700">
                          <FaUserCog /> CHEF
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-2 mt-2
                                         px-3 py-1 rounded-full
                                         text-xs font-medium
                                         bg-gray-100 text-gray-700">
                          <FaUser /> {user.role?.toUpperCase() || 'USER'}
                        </span>
                      )}
                    </div>

                    {/* META */}
                    <div className="mt-4 pt-4 border-t text-sm flex justify-between opacity-80">
                      <div>
                        <p className="font-medium">Unit</p>
                        <p>{user.unit ? user.unit.name : 'N/A'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium">Joined</p>
                        <p>{new Date(user.createdAt).toLocaleDateString('en-IN')}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* ADD / EDIT USER MODAL */}
            {showModal && (
              <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
                <div className={`w-full max-w-3xl rounded-3xl overflow-hidden shadow-2xl transition-all duration-300
                  ${isDark ? 'bg-slate-900 border border-slate-800 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>

                  {/* HEADER */}
                  <div className="relative px-8 py-5 bg-gradient-to-r from-primary to-amber-500 text-slate-900">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-2xl font-black uppercase tracking-tight">
                          {editingUser ? 'Edit User' : 'New User'}
                        </h2>
                        <p className="text-[10px] font-bold opacity-70 uppercase tracking-widest">
                          {editingUser ? 'Update user details and access' : 'Create login access for staff'}
                        </p>
                      </div>
                      <button
                        onClick={handleCloseModal}
                        className="p-2 hover:bg-black/10 rounded-full transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  {/* FORM */}
                  <form onSubmit={handleSubmit} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <label className="block">
                        <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Username</span>
                        <input
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          value={formData.username}
                          onChange={e => setFormData({ ...formData, username: e.target.value })}
                          required
                        />
                      </label>

                      <label className="block">
                        <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                          {editingUser
                            ? 'Password (leave blank to keep current)'
                            : 'Temporary Password'}
                        </span>
                        <input
                          type="password"
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          placeholder={
                            editingUser
                              ? 'Leave blank'
                              : 'Enter password'
                          }
                          value={formData.password}
                          onChange={e => setFormData({ ...formData, password: e.target.value })}
                          required={!editingUser}
                        />
                      </label>
                    </div>

                    <div className="space-y-4">
                      <label className="block">
                        <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Role</span>
                        <select
                          className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                          ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                          value={formData.role}
                          onChange={e => setFormData({ ...formData, role: e.target.value })}
                        >
                          <option value="user" className={isDark ? 'bg-slate-900' : ''}>User</option>
                          <option value="chef" className={isDark ? 'bg-slate-900' : ''}>Chef</option>
                          <option value="analyst" className={isDark ? 'bg-slate-900' : ''}>
                            Analytics Viewer
                          </option>
                          <option value="admin" className={isDark ? 'bg-slate-900' : ''}>Admin</option>
                        </select>
                      </label>

                      {formData.role === 'user' && (
                        <label className="block">
                          <span className={`block text-[10px] font-black uppercase tracking-widest mb-1.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Canteen Unit</span>
                          <select
                            className={`w-full px-4 py-3 rounded-xl border focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all duration-200
                            ${isDark ? 'bg-slate-800 border-slate-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 focus:bg-white'}`}
                            value={formData.unit_id}
                            onChange={e => setFormData({ ...formData, unit_id: e.target.value })}
                            required
                          >
                            <option value="" className={isDark ? 'bg-slate-900' : ''}>Select Unit</option>
                            {units.map(unit => (
                              <option key={unit.id} value={unit.id} className={isDark ? 'bg-slate-900' : ''}>
                                {unit.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </div>

                    <div className="md:col-span-2 flex gap-4 pt-6">
                      <button
                        type="submit"
                        className="flex-[2] py-4 rounded-xl !bg-[#fac639] text-slate-900 font-black uppercase tracking-wider shadow-lg shadow-primary/30 hover:!bg-[#e9b62f] hover:scale-[1.02] active:scale-95 transition-all"
                      >
                        {editingUser ? 'Update User' : 'Create User'}
                      </button>
                      <button
                        type="button"
                        onClick={handleCloseModal}
                        className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-wider transition-all
                        ${isDark ? 'bg-slate-800 text-white hover:bg-slate-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

          </div>
        </div>
      </AdminNavbar>
    </Layout>
  );
};

export default Users;