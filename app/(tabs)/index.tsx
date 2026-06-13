import React, { useState, useEffect } from 'react';
import { 
  View, Text, TextInput, TouchableOpacity, StyleSheet, 
  FlatList, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, Image, Modal, Linking, Dimensions 
} from 'react-native';
import { Feather } from '@expo/vector-icons';

// 🚨 API 
const API_URL = 'https://sheetdb.io/api/v1/hugd4ans6euke';
const { width, height } = Dimensions.get('window');

export default function App() {
  // === 🛡️ STATE UNTUK PINTU LOGIN ===
  const [authScreen, setAuthScreen] = useState('splash'); 
  const [email, setEmail] = useState('');
  const [showProfile, setShowProfile] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // === 📊 STATE UNTUK APLIKASI UTAMA ===
  const [transactions, setTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'utama' | 'tabungan'>('utama'); 
  const [type, setType] = useState('pemasukan'); 
  const [showBalance, setShowBalance] = useState(true); 
  const [amount, setAmount] = useState(''); 
  const [displayAmount, setDisplayAmount] = useState(''); 
  const [description, setDescription] = useState('');
  const [month, setMonth] = useState(''); 
  const [target, setTarget] = useState(''); 
  const [showHistoryModal, setShowHistoryModal] = useState(false);

  // === LOGIN & REGISTER ===
  const handleRegister = async () => {
    if (!email || !password || !confirmPassword) {
      return Alert.alert('Oops!', 'Lengkapi semua datanya ya bosku!');
    }
    if (password !== confirmPassword) {
      return Alert.alert('Oops!', 'Passwordnya nggak cocok nih!');
    }

    setIsLoading(true);
    try {
      const newUser = {
        id: Date.now().toString(),
        email: email.toLowerCase(),
        password: password 
      };

      const response = await fetch(`${API_URL}?sheet=Users`, {
        method: 'POST',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: [newUser] })
      });
      const result = await response.json();

      if (result.created === 1) {
        Alert.alert('Sukses! 🎉', 'Akun berhasil dibuat. Silakan Sign in.');
        setAuthScreen('signin');
        setPassword('');
        setConfirmPassword('');
      } else {
        Alert.alert('Gagal', 'Aduh, gagal bikin akun di SheetDB.');
      }
    } catch (error) {
      Alert.alert('Error', 'Koneksi bermasalah.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!email || !password) {
      return Alert.alert('Oops!', 'Email dan Password wajib diisi!');
    }

    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/search?email=${email.toLowerCase()}&sheet=Users`);
      const users = await response.json();

      if (users && users.length > 0) {
        const user = users[0];
        if (user.password === password) {
          setAuthScreen('main');
          setPassword('');
        } else {
          Alert.alert('Gagal Login', 'Password salah nih, coba ingat-ingat lagi!');
        }
      } else {
        Alert.alert('Gagal Login', 'Email belum terdaftar. Yuk Sign up dulu!');
      }
    } catch (error) {
      Alert.alert('Error', 'Gagal login. Coba cek koneksi internetmu.');
    } finally {
      setIsLoading(false);
    }
  };

  // === FUNGSI APLIKASI UTAMA ===
  useEffect(() => { 
    if(authScreen === 'main') { fetchData(); }
  }, [authScreen]);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/search?userEmail=${email.toLowerCase()}&sheet=Database`);
      const data = await response.json();
      
      if (Array.isArray(data) && data.length > 0) {
        setTransactions(data.reverse());
      } else {
        setTransactions([]);
      }
    } catch (error) { console.log(error); } finally { setIsLoading(false); }
  };

  const addTransaction = async () => {
    if (!amount) return Alert.alert('Oops!', 'Nominal wajib diisi!');
    if (type !== 'nabung' && !description) return Alert.alert('Oops!', 'Catatan wajib diisi!');
    if (type === 'nabung' && (!month || !target)) return Alert.alert('Oops!', 'Bulan dan Target wajib diisi!');

    const newTransaction = {
      id: Date.now().toString(),
      userEmail: email.toLowerCase(),
      createdAt: `${new Date().getDate()}/${new Date().getMonth() + 1}/${new Date().getFullYear()}`,
      type: type, category: '', amount: amount,
      description: type === 'nabung' ? '' : description,
      month: type === 'nabung' ? month : '',
      target: type === 'nabung' ? target : ''
    };

    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}?sheet=Database`, {
        method: 'POST', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: [newTransaction] })
      });
      const result = await response.json();
      if (result.created === 1) {
        setTransactions([newTransaction, ...transactions]);
        
        // Kosongkan state setelah berhasil simpan
        setAmount(''); 
        setDisplayAmount(''); 
        setDescription(''); 
        setMonth(''); 
        setTarget('');
        
        Alert.alert('Mantap! 🎉', 'Transaksi berhasil disimpan!');
      } else { 
        Alert.alert('Gagal', 'SheetDB menolak.'); 
      }
    } catch (error) { Alert.alert('Error', 'Koneksi bermasalah.'); } finally { setIsLoading(false); }
  };

  const deleteTransaction = async (itemId: string) => {
    Alert.alert("Hapus Catatan?", "Yakin nih mau dihapus?", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: async () => {
          setIsLoading(true);
          try {
            const url = `${API_URL}/id/${itemId}?sheet=Database`;
            const response = await fetch(url, { method: 'DELETE', headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' }});
            const result = await response.json();
            if (result.deleted === 1 || result.deleted > 0) {
              setTransactions(transactions.filter(item => item.id !== itemId));
            }
          } catch (error) { Alert.alert('Error', 'Gagal hapus data.'); } finally { setIsLoading(false); }
        }
      }
    ]);
  };

  // === FUNGSI KELOLA AKUN ===
  const openProfile = () => {
    setEditEmail(email);
    setEditPassword(password);
    setShowProfile(true);
  };

  const handleUpdateProfile = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/email/${email.toLowerCase()}?sheet=Users`, {
        method: 'PUT',
        headers: { 'Accept': 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: { email: editEmail.toLowerCase(), password: editPassword } })
      });
      const result = await response.json();
      
      if (result.updated === 1 || result.updated > 0) {
        setEmail(editEmail);
        setPassword(editPassword);
        Alert.alert('Sukses', 'Profil berhasil diupdate!');
        setShowProfile(false);
      }
    } catch (error) { Alert.alert('Error', 'Gagal update profil.'); } finally { setIsLoading(false); }
  };

  const handleDeleteAccount = () => {
    Alert.alert("Hapus Akun?", "Yakin nih? Semua datamu bakal hilang lho!", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus Selamanya", style: "destructive", onPress: async () => {
          setIsLoading(true);
          try {
            await fetch(`${API_URL}/email/${email.toLowerCase()}?sheet=Users`, { method: 'DELETE' });
            setAuthScreen('splash');
            setEmail(''); setPassword(''); setShowProfile(false);
            Alert.alert('Sayonara! 👋', 'Akun kamu berhasil dihapus.');
          } catch (error) { Alert.alert('Error', 'Gagal hapus akun.'); } finally { setIsLoading(false); }
        }
      }
    ]);
  };

  const totalPemasukan = transactions.filter(t => t.type === 'pemasukan').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalPengeluaran = transactions.filter(t => t.type === 'pengeluaran').reduce((sum, t) => sum + Number(t.amount), 0);
  const totalNabung = transactions.filter(t => t.type === 'nabung').reduce((sum, t) => sum + Number(t.amount), 0);
  const saldoUtama = totalPemasukan - totalPengeluaran - totalNabung;
  const saldoTabungan = totalNabung;
  const formatRp = (angka: number) => 'Rp ' + (angka || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

  const switchView = () => {
    if (viewMode === 'utama') { setViewMode('tabungan'); setType('nabung'); } 
    else { setViewMode('utama'); setType('pemasukan'); }
  };

  const filteredTransactions = transactions.filter(item => viewMode === 'utama' ? item.type !== 'nabung' : item.type === 'nabung');

  // ==========================================
  // 1. LAYAR SPLASH
  // ==========================================
  if (authScreen === 'splash') {
    return (
      <View style={styles.authContainer}>
        <Image source={require('../../assets/images/curve-1.png')} style={styles.aksenTop} resizeMode="contain" />
        <Image source={require('../../assets/images/curve-2.png')} style={styles.aksenMid} resizeMode="contain" />

        <View style={styles.splashTop}>
          <Image source={require('../../assets/images/icon-name-aplikasi.png')} style={styles.logoAuth} resizeMode="contain" />
          <Text style={styles.welcomeText}>Welcome <Text style={{fontWeight: '900', color: '#2563EB'}}>Back!</Text></Text>
          <Text style={styles.quoteText}>Satu langkah lebih dekat{"\n"}menuju kebebasan finansial.</Text>
        </View>

        <View style={styles.splashBottom}>
          <TouchableOpacity style={styles.btnOutline} onPress={() => setAuthScreen('signin')}>
            <Text style={styles.btnOutlineText}>Sign in</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.btnFilled} onPress={() => setAuthScreen('signup')}>
            <Text style={styles.btnFilledText}>Sign up</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // ==========================================
  // 2. LAYAR SIGN IN & SIGN UP
  // ==========================================
  if (authScreen === 'signin' || authScreen === 'signup') {
    const isLogin = authScreen === 'signin';
    return (
      <KeyboardAvoidingView style={styles.authContainer} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.formTopArea}>
          <Image source={require('../../assets/images/icon-name-aplikasi.png')} style={styles.logoAuth} resizeMode="contain" />
        </View>

        <View style={styles.formBottomArea}>
          <View style={styles.formHeaderRow}>
            <TouchableOpacity onPress={() => setAuthScreen('splash')} style={{ marginRight: 15 }}>
              <Feather name="arrow-left" size={28} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.authTitle}>{isLogin ? 'Sign in' : 'Sign up'}</Text>
          </View>
          
          <TextInput 
            style={styles.authInput} 
            placeholder="Email: example@gmail.com" 
            placeholderTextColor="rgba(255,255,255,0.7)"
            value={email} onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <TextInput 
            style={styles.authInput} 
            placeholder="Password" 
            placeholderTextColor="rgba(255,255,255,0.7)" 
            secureTextEntry 
            value={password} onChangeText={setPassword}
          />
          
          {!isLogin && (
            <TextInput 
              style={styles.authInput} 
              placeholder="Confirm Password" 
              placeholderTextColor="rgba(255,255,255,0.7)" 
              secureTextEntry 
              value={confirmPassword} onChangeText={setConfirmPassword}
            />
          )}

          <TouchableOpacity style={[styles.btnFilled, {marginTop: 15}]} onPress={isLogin ? handleLogin : handleRegister}>
            <Text style={styles.btnFilledText}>{isLogin ? 'Sign in' : 'Sign up'}</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // ==========================================
  // 3. LAYAR APLIKASI UTAMA (DOMPETKU)
  // ==========================================
  const renderHeader = (
    <View>
      <View style={styles.headerWhite}>
        <View style={styles.topBar}>
          <Image source={require('../../assets/images/icon-name-aplikasi.png')} style={styles.logoImage} resizeMode="contain" />
          <TouchableOpacity onPress={openProfile}>
            <Image 
              source={{ uri: `https://ui-avatars.com/api/?name=${email}&background=1E3A8A&color=fff&rounded=true&bold=true` }} 
              style={{ width: 45, height: 45, borderRadius: 25 }} 
            />
          </TouchableOpacity>
        </View>

        <View style={styles.saldoContainer}>
          <View style={{flexDirection: 'row', alignItems: 'center', gap: 8}}>
            <Text style={[styles.saldoTitle, viewMode === 'tabungan' && styles.textTeal]}>{viewMode === 'utama' ? 'Saldo Utama' : 'Tabungan'}</Text>
            <TouchableOpacity onPress={() => setShowBalance(!showBalance)}>
              <Feather name={showBalance ? "eye" : "eye-off"} size={18} color={viewMode === 'tabungan' ? '#14B8A6' : '#3B82F6'} />
            </TouchableOpacity>
          </View>
          <Text style={[styles.saldoAmount, viewMode === 'tabungan' && styles.textTeal]}>{showBalance ? formatRp(viewMode === 'utama' ? saldoUtama : saldoTabungan) : 'Rp ••••••••'}</Text>
          <TouchableOpacity style={[styles.pillBtn, viewMode === 'tabungan' ? styles.pillBtnUtama : styles.pillBtnTabungan]} onPress={switchView}>
            <Text style={[viewMode === 'tabungan' ? styles.pillTextUtama : styles.pillTextTabungan]}>
              {viewMode === 'utama' ? `Tabungan: ${formatRp(saldoTabungan)}` : `Saldo Utama: ${formatRp(saldoUtama)}`}
            </Text>
          </TouchableOpacity>
        </View>

        {viewMode === 'utama' && (
          <View style={styles.rekapRow}>
            <Text style={styles.rekapMasuk}>Pemasukan: {formatRp(totalPemasukan)}</Text>
            <Text style={styles.rekapKeluar}>Pengeluaran: {formatRp(totalPengeluaran)}</Text>
          </View>
        )}
      </View>

      <View style={styles.bodyBlue}>
        {viewMode === 'utama' && (
          <View style={styles.toggleRow}>
            <TouchableOpacity style={[styles.bigToggleBtn, type === 'pemasukan' && styles.bigToggleActiveMasuk]} onPress={() => setType('pemasukan')}>
              <Feather name="arrow-down-left" size={36} color={type === 'pemasukan' ? '#3B82F6' : '#9CA3AF'} />
              <Text style={[styles.bigToggleText, type === 'pemasukan' ? styles.textBlue : styles.textGray]}>Pemasukan</Text>
            </TouchableOpacity>
            <TouchableOpacity style={[styles.bigToggleBtn, type === 'pengeluaran' && styles.bigToggleActiveKeluar]} onPress={() => setType('pengeluaran')}>
              <Feather name="arrow-up-right" size={36} color={type === 'pengeluaran' ? '#EF4444' : '#9CA3AF'} />
              <Text style={[styles.bigToggleText, type === 'pengeluaran' ? styles.textRed : styles.textGray]}>Pengeluaran</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.formCard}>
          <Text style={[styles.formTitle, type === 'pemasukan' ? styles.textBlue : type === 'pengeluaran' ? styles.textRed : styles.textTeal]}>
            {type === 'pemasukan' ? 'Pemasukan' : type === 'pengeluaran' ? 'Pengeluaran' : 'Tabungan'}
          </Text>
          
          {/* /// TEXTINPUT RUPIAH OTOMATIS  */}
          <TextInput 
            style={styles.inputBox} 
            placeholder="Nominal (contoh: 50.000)" 
            keyboardType="numeric" 
            value={displayAmount} 
            onChangeText={(text) => {
              // 1. Bersihkan semua karakter selain angka
              const rawText = text.replace(/[^0-9]/g, ''); 
              // 2. Tambahkan titik setiap 3 digit
              const formatted = rawText.replace(/\B(?=(\d{3})+(?!\d))/g, "."); 
              // 3. Update state
              setDisplayAmount(formatted); 
              setAmount(rawText);
            }} 
          />

          {type === 'nabung' ? (
            <>
              <TextInput style={styles.inputBox} placeholder="Bulan: Contoh (Maret)" value={month} onChangeText={setMonth} />
              <TextInput style={styles.inputBox} placeholder="Target: Contoh (Beli Motor)" value={target} onChangeText={setTarget} />
            </>
          ) : (
            <TextInput style={styles.inputBox} placeholder="Catatan: Contoh (Gaji Bulan Maret)" value={description} onChangeText={setDescription} />
          )}
          <TouchableOpacity style={[styles.btnSimpan, type === 'pemasukan' ? styles.bgBlue : type === 'pengeluaran' ? styles.bgRed : styles.bgTeal]} onPress={addTransaction} disabled={isLoading}>
            {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnSimpanText}>Simpan Transaksi</Text>}
          </TouchableOpacity>
        </View>

        <View style={styles.riwayatHeader}>
          <Text style={styles.riwayatTitle}>Riwayat {viewMode === 'utama' ? 'Transaksi' : 'Tabungan'}</Text>
          <TouchableOpacity onPress={() => setShowHistoryModal(true)}>
            <Text style={styles.riwayatSub}>Lihat semua</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  return (
    <KeyboardAvoidingView style={styles.containerApp} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <FlatList
        data={filteredTransactions}
        keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
        ListHeaderComponent={renderHeader} 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        ListEmptyComponent={() => (<Text style={{textAlign: 'center', color: 'rgba(255,255,255,0.7)', marginTop: 20}}>Belum ada riwayat</Text>)}
        renderItem={({ item }) => (
          <View style={styles.itemCard}>
            <View style={styles.iconBgList}><Text style={{fontSize: 20}}>{item.type === 'pemasukan' ? '💰' : item.type === 'pengeluaran' ? '💸' : '🏦'}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemDesc}>{item.type === 'nabung' ? item.target : item.description}</Text>
              <Text style={styles.itemCat}>{item.type === 'nabung' ? `Bulan ${item.month}` : item.type} • {item.createdAt}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={[styles.textAmountList, item.type === 'pemasukan' ? styles.textMasukList : item.type === 'pengeluaran' ? styles.textKeluarList : styles.textNabungList]}>
                {item.type === 'pemasukan' ? '+' : item.type === 'pengeluaran' ? '-' : ''} {formatRp(item.amount)}
              </Text>
              <TouchableOpacity style={{flexDirection: 'row', alignItems: 'center', marginTop: 8}} onPress={() => deleteTransaction(item.id)}>
                <Feather name="trash-2" size={12} color="#EF4444" style={{marginRight: 4}} />
                <Text style={styles.textDelete}>Hapus</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />

      {/* ===== MODAL "LIHAT SEMUA" ===== */}
      <Modal visible={showHistoryModal} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: '#F9FAFB', paddingTop: Platform.OS === 'ios' ? 40 : 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#1F2937' }}>Semua Riwayat</Text>
            <TouchableOpacity onPress={() => setShowHistoryModal(false)} style={{ padding: 8, backgroundColor: '#F3F4F6', borderRadius: 20 }}>
              <Feather name="x" size={24} color="#4B5563" />
            </TouchableOpacity>
          </View>
          <View style={{ padding: 20 }}>
            <TouchableOpacity 
              style={{ backgroundColor: '#10B981', padding: 15, borderRadius: 16, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}
              onPress={() => Linking.openURL('https://docs.google.com/spreadsheets/d/1bKaY1E718WUarfB769nXR-JE-Py-HEM8HW4MjgRQL6I/edit')}
            >
              <Feather name="file-text" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={{ color: 'white', fontWeight: 'bold', fontSize: 16 }}>Buka Google Sheets</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={transactions} 
            keyExtractor={(item, index) => item.id ? item.id.toString() : index.toString()}
            contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 40 }}
            renderItem={({ item }) => (
              <View style={[styles.itemCard, { marginHorizontal: 0, borderWidth: 1, borderColor: '#F3F4F6', elevation: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemDesc}>{item.type === 'nabung' ? item.target : item.description}</Text>
                  <Text style={styles.itemCat}>{item.type === 'nabung' ? `Bulan ${item.month}` : item.type} • {item.createdAt}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[styles.textAmountList, item.type === 'pemasukan' ? styles.textMasukList : item.type === 'pengeluaran' ? styles.textKeluarList : styles.textNabungList]}>
                    {item.type === 'pemasukan' ? '+' : item.type === 'pengeluaran' ? '-' : ''} {formatRp(item.amount)}
                  </Text>
                  <TouchableOpacity style={{flexDirection: 'row', alignItems: 'center', marginTop: 8, padding: 5}} onPress={() => deleteTransaction(item.id)}>
                    <Feather name="trash-2" size={14} color="#EF4444" style={{marginRight: 4}} />
                    <Text style={styles.textDelete}>Hapus</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>
      </Modal>

      {/* ===== NAVBAR BAWAH ===== */}
      <View style={styles.customNavBar}>
        <TouchableOpacity style={styles.navItem} onPress={() => { setViewMode('utama'); setType('pemasukan'); }}>
          <Feather name="arrow-down-left" size={24} color={viewMode === 'utama' && type === 'pemasukan' ? '#3B82F6' : '#9CA3AF'} />
          <Text style={[styles.navText, viewMode === 'utama' && type === 'pemasukan' && { color: '#3B82F6', fontWeight: 'bold' }]}>Masuk</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => { setViewMode('utama'); setType('pengeluaran'); }}>
          <Feather name="arrow-up-right" size={24} color={viewMode === 'utama' && type === 'pengeluaran' ? '#EF4444' : '#9CA3AF'} />
          <Text style={[styles.navText, viewMode === 'utama' && type === 'pengeluaran' && { color: '#EF4444', fontWeight: 'bold' }]}>Keluar</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => { setViewMode('tabungan'); setType('nabung'); }}>
          <Feather name="target" size={24} color={viewMode === 'tabungan' ? '#10B981' : '#9CA3AF'} />
          <Text style={[styles.navText, viewMode === 'tabungan' && { color: '#10B981', fontWeight: 'bold' }]}>Nabung</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={() => setShowHistoryModal(true)}>
          <Feather name="clock" size={24} color="#9CA3AF" />
          <Text style={styles.navText}>Riwayat</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.navItem} onPress={openProfile}>
          <Feather name="user" size={24} color="#9CA3AF" />
          <Text style={styles.navText}>Profil</Text>
        </TouchableOpacity>
      </View>

      {/* ===== MODAL PROFILE (KELOLA AKUN) ===== */}
      <Modal visible={showProfile} animationType="slide" presentationStyle="pageSheet">
        <View style={{ flex: 1, backgroundColor: '#F8FAFC', paddingTop: Platform.OS === 'ios' ? 40 : 20 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingBottom: 15, borderBottomWidth: 1, borderBottomColor: '#E5E7EB' }}>
            <Text style={{ fontSize: 20, fontWeight: 'bold', color: '#1F2937' }}>Kelola Akun</Text>
            <TouchableOpacity onPress={() => setShowProfile(false)} style={{ padding: 8, backgroundColor: '#F3F4F6', borderRadius: 20 }}>
              <Feather name="x" size={24} color="#4B5563" />
            </TouchableOpacity>
          </View>

          <View style={{ padding: 20, alignItems: 'center' }}>
            <Image 
              source={{ uri: `https://ui-avatars.com/api/?name=${email}&background=1E3A8A&color=fff&size=120&bold=true` }} 
              style={{ width: 100, height: 100, borderRadius: 50, marginBottom: 20 }} 
            />
            
            <View style={{ width: '100%', marginBottom: 15 }}>
              <Text style={{ marginBottom: 5, color: '#4B5563', fontWeight: 'bold' }}>Email</Text>
              <TextInput style={styles.inputBox} value={editEmail} onChangeText={setEditEmail} autoCapitalize="none" />
            </View>

            <View style={{ width: '100%', marginBottom: 25 }}>
              <Text style={{ marginBottom: 5, color: '#4B5563', fontWeight: 'bold' }}>Password Baru</Text>
              <TextInput style={styles.inputBox} value={editPassword} onChangeText={setEditPassword} secureTextEntry />
            </View>

            <TouchableOpacity style={[styles.btnFilled, { backgroundColor: '#3B82F6', width: '100%', marginBottom: 15 }]} onPress={handleUpdateProfile} disabled={isLoading}>
              {isLoading ? <ActivityIndicator color="#fff" /> : <Text style={{ color: 'white', fontSize: 16, fontWeight: 'bold' }}>Simpan Perubahan</Text>}
            </TouchableOpacity>

            <TouchableOpacity style={{ width: '100%', padding: 15, borderWidth: 1, borderColor: '#EF4444', borderRadius: 16, alignItems: 'center', marginBottom: 30 }} onPress={handleDeleteAccount}>
              <Text style={{ color: '#EF4444', fontWeight: 'bold', fontSize: 16 }}>Hapus Akun Selamanya</Text>
            </TouchableOpacity>

            <TouchableOpacity style={{ flexDirection: 'row', alignItems: 'center' }} onPress={() => { setShowProfile(false); setAuthScreen('splash'); setEmail(''); setPassword(''); }}>
              <Feather name="log-out" size={20} color="#6B7280" style={{ marginRight: 8 }} />
              <Text style={{ color: '#6B7280', fontSize: 16, fontWeight: 'bold' }}>Keluar (Log Out)</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

// === STYLESHEET GABUNGAN ===
const styles = StyleSheet.create({
  authContainer: { flex: 1, backgroundColor: '#F8FAFC', justifyContent: 'space-between' },
  aksenTop: { position: 'absolute', top: 20, right: -70, width: 170, height: 170 },
  aksenMid: { position: 'absolute', top: '45%', left: -45, width: 100, height: 180 },
  splashTop: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 30 },
  logoAuth: { width: 220, height: 80, marginBottom: 30 },
  welcomeText: { fontSize: 32, color: '#3B82F6', textAlign: 'center', marginBottom: 15 },
  quoteText: { fontSize: 16, color: '#2563EB', textAlign: 'center', lineHeight: 24, fontWeight: '500' },
  splashBottom: { backgroundColor: '#2563EB', borderTopLeftRadius: 50, borderTopRightRadius: 50, paddingHorizontal: 30, paddingTop: 45, paddingBottom: Platform.OS === 'ios' ? 50 : 35, alignItems: 'center' },
  formTopArea: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  formBottomArea: { backgroundColor: '#2563EB', borderTopLeftRadius: 50, borderTopRightRadius: 50, paddingHorizontal: 30, paddingTop: 40, paddingBottom: Platform.OS === 'ios' ? 50 : 35, alignItems: 'center' },
  formHeaderRow: { width: '100%', flexDirection: 'row', alignItems: 'center', marginBottom: 30 },
  authTitle: { fontSize: 32, fontWeight: 'bold', color: '#FFFFFF' },
  authInput: { width: '100%', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.4)', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 16, padding: 16, fontSize: 16, color: '#FFFFFF', marginBottom: 16 },
  btnOutline: { width: '100%', borderWidth: 2, borderColor: '#FFFFFF', borderRadius: 16, paddingVertical: 16, alignItems: 'center', marginBottom: 15 },
  btnOutlineText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  btnFilled: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 16, paddingVertical: 16, alignItems: 'center' },
  btnFilledText: { color: '#2563EB', fontSize: 18, fontWeight: 'bold' },
  containerApp: { flex: 1, backgroundColor: '#5C88F2' }, 
  headerWhite: { backgroundColor: '#FFFFFF', borderBottomLeftRadius: 40, borderBottomRightRadius: 40, paddingTop: 60, paddingHorizontal: 25, paddingBottom: 25, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 5, zIndex: 10 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 25 },
  logoImage: { width: 150, height: 40 }, 
  userIconBg: { backgroundColor: '#EF4444', width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  saldoContainer: { marginBottom: 15 },
  saldoTitle: { fontSize: 18, fontWeight: '700', color: '#3B82F6' },
  textTeal: { color: '#14B8A6' }, 
  saldoAmount: { fontSize: 42, fontWeight: 'bold', color: '#3B82F6', marginTop: 5, letterSpacing: -1 },
  pillBtn: { alignSelf: 'flex-start', paddingVertical: 6, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, marginTop: 10 },
  pillBtnTabungan: { backgroundColor: '#F0FDFA', borderColor: '#CCFBF1' },
  pillTextTabungan: { color: '#0D9488', fontWeight: '600', fontSize: 13 },
  pillBtnUtama: { backgroundColor: '#EFF6FF', borderColor: '#DBEAFE' },
  pillTextUtama: { color: '#2563EB', fontWeight: '600', fontSize: 13 },
  rekapRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 15, marginTop: 15 },
  rekapMasuk: { color: '#3B82F6', fontWeight: '600', fontSize: 12 },
  rekapKeluar: { color: '#EF4444', fontWeight: '600', fontSize: 12 },
  bodyBlue: { paddingHorizontal: 20, paddingTop: 25 },
  toggleRow: { flexDirection: 'row', gap: 15, marginBottom: 20 },
  bigToggleBtn: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 24, paddingVertical: 20, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 3, borderWidth: 2, borderColor: 'transparent' },
  bigToggleActiveMasuk: { borderColor: '#93C5FD', transform: [{scale: 1.02}] },
  bigToggleActiveKeluar: { borderColor: '#FCA5A5', transform: [{scale: 1.02}] },
  bigToggleText: { fontSize: 16, fontWeight: '700', marginTop: 10 },
  textBlue: { color: '#3B82F6' }, textRed: { color: '#EF4444' }, textGray: { color: '#9CA3AF' },
  formCard: { backgroundColor: '#FFFFFF', borderRadius: 28, padding: 25, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 10, elevation: 4 },
  formTitle: { fontSize: 22, fontWeight: 'bold', marginBottom: 20 },
  inputBox: { backgroundColor: '#F9FAFB', borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 16, padding: 16, fontSize: 15, color: '#374151', marginBottom: 15 },
  btnSimpan: { borderRadius: 16, paddingVertical: 18, alignItems: 'center', marginTop: 5 },
  bgBlue: { backgroundColor: '#3B82F6' }, bgRed: { backgroundColor: '#EF4444' }, bgTeal: { backgroundColor: '#10B981' },
  btnSimpanText: { color: '#FFFFFF', fontSize: 18, fontWeight: 'bold' },
  riwayatHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 30, marginBottom: 15 },
  riwayatTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: 'bold' },
  riwayatSub: { color: 'rgba(255,255,255,0.8)', fontSize: 14, fontWeight: '500' },
  itemCard: { flexDirection: 'row', backgroundColor: '#FFFFFF', padding: 16, borderRadius: 20, marginBottom: 12, alignItems: 'center', marginHorizontal: 20, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 2 },
  iconBgList: { width: 45, height: 45, backgroundColor: '#F3F4F6', borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginRight: 15 },
  itemDesc: { fontSize: 16, fontWeight: 'bold', color: '#1F2937', marginBottom: 4 },
  itemCat: { fontSize: 12, color: '#9CA3AF', textTransform: 'capitalize', fontWeight: '500' },
  textAmountList: { fontWeight: '900', fontSize: 16 },
  textMasukList: { color: '#10B981' }, textKeluarList: { color: '#EF4444' }, textNabungList: { color: '#F59E0B' },
  textDelete: { color: '#EF4444', fontSize: 11, fontWeight: '700' },


// STYLES NAVBAR BAWAH CUSTOM
  customNavBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingBottom: Platform.OS === 'ios' ? 25 : 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 10,
  },
  navItem: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    fontSize: 11,
    marginTop: 4,
    color: '#9CA3AF',
  }});