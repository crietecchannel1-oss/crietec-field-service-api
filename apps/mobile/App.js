import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Image, Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3333';

const promptExamples = [
  'Me transforme em jogador de futebol profissional',
  'Deixe meu rosto estilo anime',
  'Crie um filtro de luxo, com brilho e fundo neon',
  'Quero uma maquiagem bonita com pele realista',
  'Coloque um fundo de praia ao por do sol'
];

const fallbackFilters = [
  { id: 'football', name: 'Jogador de futebol', prompt: 'jogador de futebol profissional' },
  { id: 'anime', name: 'Anime', prompt: 'estilo anime moderno' },
  { id: 'pixar', name: 'Pixar/3D cartoon', prompt: '3D cartoon cinematografico' },
  { id: 'luxury', name: 'Luxo neon', prompt: 'luxo com brilho e fundo neon' },
  { id: 'makeup', name: 'Maquiagem realista', prompt: 'maquiagem bonita com pele realista' }
];

async function readJsonResponse(response) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Erro na comunicacao com a API');
  return data;
}

export default function App() {
  const [screen, setScreen] = useState('login');
  const [user, setUser] = useState({ id: 'demo-user', name: 'Criador', plan: 'gratis' });
  const [prompt, setPrompt] = useState('');
  const [imageUri, setImageUri] = useState(null);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [filters, setFilters] = useState(fallbackFilters);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [legalDocument, setLegalDocument] = useState(null);
  const [legalLoading, setLegalLoading] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef(null);

  const title = useMemo(() => ({
    login: 'Entrar',
    home: 'CrieteC Filter',
    camera: 'Camera',
    create: 'Criar filtro',
    result: 'Resultado',
    history: 'Historico',
    profile: 'Perfil'
  })[screen], [screen]);

  useEffect(() => {
    if (screen !== 'login') {
      refreshAppData(user.id);
    }
  }, [screen, user.id]);

  async function refreshAppData(userId = user.id) {
    setSyncing(true);
    try {
      const [filtersResponse, generationsResponse, userResponse] = await Promise.all([
        fetch(`${API_URL}/filters`),
        fetch(`${API_URL}/generations?userId=${encodeURIComponent(userId)}`),
        fetch(`${API_URL}/users/${encodeURIComponent(userId)}`)
      ]);
      const [filtersData, generationsData, userData] = await Promise.all([
        readJsonResponse(filtersResponse),
        readJsonResponse(generationsResponse),
        readJsonResponse(userResponse)
      ]);
      setFilters(filtersData.length ? filtersData : fallbackFilters);
      setHistory(generationsData);
      setUser(userData);
    } catch {
      setFilters((items) => items.length ? items : fallbackFilters);
    } finally {
      setSyncing(false);
    }
  }

  async function login() {
    setLoading(true);
    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@crietecfilter.app', name: 'Criador CrieteC' })
      });
      const data = await readJsonResponse(response);
      setUser(data.user);
      setScreen('home');
      refreshAppData(data.user.id);
    } catch (error) {
      Alert.alert('Nao foi possivel entrar', error.message);
    } finally {
      setLoading(false);
    }
  }

  async function pickImage() {
    const pick = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.9
    });
    if (!pick.canceled) {
      setImageUri(pick.assets[0].uri);
      setScreen('create');
    }
  }

  async function takePhoto() {
    if (!permission?.granted) {
      await requestPermission();
      return;
    }
    const photo = await cameraRef.current?.takePictureAsync({ quality: 0.9 });
    if (photo?.uri) {
      setImageUri(photo.uri);
      setScreen('create');
    }
  }

  async function generateFilter() {
    if (!prompt.trim()) {
      Alert.alert('Descreva o filtro', 'Digite o filtro que voce quer criar.');
      return;
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('userId', user.id);
      formData.append('prompt', prompt);
      if (imageUri) {
        const extension = imageUri.split('.').pop()?.toLowerCase() || 'jpg';
        const mimeType = extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg';
        formData.append('image', {
          uri: imageUri,
          name: `crietec-filter-input.${extension}`,
          type: mimeType
        });
      }

      const response = await fetch(`${API_URL}/generations`, {
        method: 'POST',
        body: formData
      });
      const data = await readJsonResponse(response);
      setUser(data.user);
      setResult(data.generation);
      setHistory((items) => [data.generation, ...items]);
      setScreen('result');
    } catch (error) {
      Alert.alert('Nao foi possivel gerar', error.message);
    } finally {
      setLoading(false);
    }
  }
  async function deleteHistoryItem(item) {
    try {
      const response = await fetch(`${API_URL}/generations/${encodeURIComponent(item.id)}?userId=${encodeURIComponent(user.id)}`, {
        method: 'DELETE'
      });
      await readJsonResponse(response);
      setHistory((items) => items.filter((entry) => entry.id !== item.id));
    } catch (error) {
      Alert.alert('Nao foi possivel apagar', error.message);
    }
  }

  async function materializeGeneratedImage() {
    if (!result) throw new Error('Nenhum resultado disponivel.');
    const targetUri = `${FileSystem.cacheDirectory}crietec-filter-${result.id || Date.now()}.png`;
    if (result.generatedBase64) {
      await FileSystem.writeAsStringAsync(targetUri, result.generatedBase64, {
        encoding: FileSystem.EncodingType.Base64
      });
      return targetUri;
    }
    if (result.generatedFileUrl) {
      const download = await FileSystem.downloadAsync(result.generatedFileUrl, targetUri);
      return download.uri;
    }
    throw new Error('Resultado sem imagem para salvar.');
  }

  async function saveResultToGallery() {
    try {
      const permissionResult = await MediaLibrary.requestPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permissao necessaria', 'Permita acesso a galeria para salvar o filtro.');
        return;
      }
      const localUri = await materializeGeneratedImage();
      await MediaLibrary.saveToLibraryAsync(localUri);
      Alert.alert('Salvo', 'O filtro foi salvo na sua galeria.');
    } catch (error) {
      Alert.alert('Nao foi possivel salvar', error.message);
    }
  }

  async function shareResult() {
    try {
      const localUri = await materializeGeneratedImage();
      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        Alert.alert('Compartilhamento indisponivel', 'Este dispositivo nao permite compartilhar arquivos agora.');
        return;
      }
      await Sharing.shareAsync(localUri, {
        mimeType: 'image/png',
        dialogTitle: 'Compartilhar CrieteC Filter'
      });
    } catch (error) {
      Alert.alert('Nao foi possivel compartilhar', error.message);
    }
  }


  async function exportMyData() {
    try {
      const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.id)}/export`);
      const data = await readJsonResponse(response);
      Alert.alert(
        'Seus dados',
        `Conta: ${data.user.email}\nFiltros: ${data.generations.length}`
      );
    } catch (error) {
      Alert.alert('Nao foi possivel exportar', error.message);
    }
  }

  function confirmDeleteAccount() {
    Alert.alert('Excluir conta', 'Isso remove sua conta e historico deste ambiente. Deseja continuar?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: deleteAccount }
    ]);
  }

  async function deleteAccount() {
    try {
      const response = await fetch(`${API_URL}/users/${encodeURIComponent(user.id)}`, { method: 'DELETE' });
      await readJsonResponse(response);
      setUser({ id: 'demo-user', name: 'Criador', plan: 'gratis' });
      setHistory([]);
      setResult(null);
      setImageUri(null);
      setPrompt('');
      setScreen('login');
      Alert.alert('Conta excluida', 'Seus dados foram removidos deste ambiente.');
    } catch (error) {
      Alert.alert('Nao foi possivel excluir', error.message);
    }
  }
  async function openLegalDocument(document) {
    setLegalLoading(true);
    try {
      const response = await fetch(`${API_URL}/legal/${document}`);
      const data = await readJsonResponse(response);
      setLegalDocument({
        title: document === 'terms' ? 'Termos de uso' : 'Politica de privacidade',
        content: data.content
      });
    } catch (error) {
      Alert.alert('Nao foi possivel abrir', error.message);
    } finally {
      setLegalLoading(false);
    }
  }

  function shell(children) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          {screen !== 'login' && (
            <Pressable style={styles.iconButton} onPress={() => setScreen('home')}>
              <Ionicons name="home-outline" size={20} color="#111827" />
            </Pressable>
          )}
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.credit}>{syncing ? 'sync' : 'Gratis'}</Text>
        </View>
        <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
        <Modal visible={Boolean(legalDocument)} animationType="slide" onRequestClose={() => setLegalDocument(null)}>
          <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
              <Text style={styles.title}>{legalDocument?.title}</Text>
              <Pressable style={styles.iconButton} onPress={() => setLegalDocument(null)}>
                <Ionicons name="close-outline" size={24} color="#111827" />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={styles.legalContent}>
              <Text style={styles.legalText}>{legalDocument?.content}</Text>
            </ScrollView>
          </SafeAreaView>
        </Modal>
        {screen !== 'login' && (
          <View style={styles.tabs}>
            {[
              ['home', 'sparkles-outline'],
              ['camera', 'camera-outline'],
              ['history', 'time-outline'],
              ['profile', 'person-outline']
            ].map(([item, icon]) => (
              <Pressable key={item} style={styles.tab} onPress={() => setScreen(item)}>
                <Ionicons name={icon} size={22} color={screen === item ? '#0f766e' : '#6b7280'} />
              </Pressable>
            ))}
          </View>
        )}
      </SafeAreaView>
    );
  }

  if (screen === 'login') {
    return shell(
      <View style={styles.hero}>
        <Image source={require('./assets/logo.png')} style={styles.logo} />
        <Text style={styles.brand}>CrieteC Filter</Text>
        <Text style={styles.subtitle}>Imagine, escreva ou fale. A IA cria o filtro.</Text>
        <Pressable style={styles.primaryButton} onPress={login} disabled={loading}>
          <Text style={styles.primaryText}>{loading ? 'Entrando...' : 'Entrar com e-mail'}</Text>
        </Pressable>
        <Pressable style={styles.secondaryButton} onPress={login} disabled={loading}><Text>Entrar com Google</Text></Pressable>
        <Pressable style={styles.secondaryButton} onPress={login} disabled={loading}><Text>Entrar com Apple</Text></Pressable>
      </View>
    );
  }

  if (screen === 'camera') {
    return shell(
      <View>
        <View style={styles.cameraBox}>
          {permission?.granted ? <CameraView ref={cameraRef} style={styles.camera} facing="front" /> : <Text>Permita acesso a camera para tirar foto.</Text>}
        </View>
        <View style={styles.row}>
          <Pressable style={styles.primaryButton} onPress={permission?.granted ? takePhoto : requestPermission}>
            <Text style={styles.primaryText}>{permission?.granted ? 'Tirar foto' : 'Permitir camera'}</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={pickImage}><Text>Galeria</Text></Pressable>
        </View>
      </View>
    );
  }

  if (screen === 'create') {
    return shell(
      <View>
        {imageUri && <Image source={{ uri: imageUri }} style={styles.preview} />}
        <TextInput
          style={styles.input}
          placeholder="Descreva o filtro que voce quer"
          value={prompt}
          onChangeText={setPrompt}
          multiline
        />
        <View style={styles.chips}>
          {promptExamples.map((item) => (
            <Pressable key={item} style={styles.chip} onPress={() => setPrompt(item)}><Text>{item}</Text></Pressable>
          ))}
        </View>
        <Pressable style={styles.primaryButton} onPress={generateFilter} disabled={loading}>
          <Text style={styles.primaryText}>{loading ? 'Gerando...' : 'Gerar com IA'}</Text>
        </Pressable>
      </View>
    );
  }

  if (screen === 'result') {
    const generatedUri = result?.generatedBase64 ? `data:image/png;base64,${result.generatedBase64}` : result?.generatedFileUrl;
    return shell(
      <View>
        <View style={styles.compare}>
          <View style={styles.beforeAfter}><Text>Antes</Text>{imageUri && <Image source={{ uri: imageUri }} style={styles.compareImage} />}</View>
          <View style={styles.beforeAfter}><Text>Depois</Text>{generatedUri && <Image source={{ uri: generatedUri }} style={styles.compareImage} />}</View>
        </View>
        <Pressable style={styles.primaryButton} onPress={shareResult}><Text style={styles.primaryText}>Compartilhar</Text></Pressable>
        <Pressable style={styles.secondaryButton} onPress={saveResultToGallery}><Text>Salvar na galeria</Text></Pressable>
        <Pressable style={styles.secondaryButton} onPress={() => setScreen('create')}><Text>Gerar novamente</Text></Pressable>
      </View>
    );
  }

  if (screen === 'history') {
    return shell(
      <View>
        <Pressable style={styles.secondaryButton} onPress={() => refreshAppData()}><Text>Atualizar historico</Text></Pressable>
        {history.length === 0 && <Text style={styles.empty}>Seu historico aparece aqui.</Text>}
        {history.map((item) => (
          <View key={item.id} style={styles.listItem}>
            <Pressable onPress={() => { setPrompt(item.prompt); setScreen('create'); }}>
              <Text style={styles.listTitle}>{item.prompt}</Text>
              <Text>{new Date(item.createdAt).toLocaleString()}</Text>
            </Pressable>
            <Pressable style={styles.inlineDangerButton} onPress={() => deleteHistoryItem(item)}>
              <Text style={styles.inlineDangerText}>Apagar</Text>
            </Pressable>
          </View>
        ))}
      </View>
    );
  }
  if (screen === 'profile') {
    return shell(
      <View style={styles.card}>
        <Text style={styles.listTitle}>{user.name}</Text>
        <Text>Plano: {user.plan}</Text>
        <Text>API: {API_URL}</Text>
        <Pressable style={styles.listItem} onPress={() => openLegalDocument('terms')} disabled={legalLoading}>
          <Text style={styles.listTitle}>Termos de uso</Text>
          <Text>Ver documento completo</Text>
        </Pressable>
        <Pressable style={styles.listItem} onPress={() => openLegalDocument('privacy')} disabled={legalLoading}>
          <Text style={styles.listTitle}>Politica de privacidade</Text>
          <Text>Ver documento completo</Text>
        </Pressable>
        <Pressable style={styles.listItem} onPress={exportMyData}>
          <Text style={styles.listTitle}>Exportar meus dados</Text>
          <Text>Ver resumo de conta e historico</Text>
        </Pressable>
        <Pressable style={styles.dangerListItem} onPress={confirmDeleteAccount}>
          <Text style={styles.dangerTitle}>Excluir conta</Text>
          <Text>Remover conta e dados deste ambiente</Text>
        </Pressable>
      </View>
    );
  }

  return shell(
    <View>
      <Text style={styles.greeting}>Ola, {user.name}</Text>
      <Pressable style={styles.primaryButton} onPress={() => setScreen('camera')}><Text style={styles.primaryText}>Criar filtro</Text></Pressable>
      <Pressable style={styles.secondaryButton} onPress={pickImage}><Text>Importar foto da galeria</Text></Pressable>
      <TextInput style={styles.input} placeholder="Descreva o filtro que voce quer" value={prompt} onChangeText={setPrompt} />
      <Pressable style={styles.primaryButton} onPress={() => setScreen('create')}><Text style={styles.primaryText}>Gerar Filtro com IA</Text></Pressable>
      <View style={styles.chips}>
        {filters.map((item) => (
          <Pressable key={item.id || item.name} style={styles.chip} onPress={() => { setPrompt(item.prompt || item.prompt_template || item.name); setScreen('create'); }}>
            <Text>{item.name}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#f8fafc' },
  header: { height: 60, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#ffffff' },
  title: { fontSize: 20, fontWeight: '800', color: '#111827' },
  credit: { color: '#0f766e', fontWeight: '700' },
  content: { padding: 16, paddingBottom: 96 },
  hero: { gap: 16, paddingTop: 80 },
  logo: { width: 180, height: 180, resizeMode: 'contain', alignSelf: 'center', marginBottom: 8 },
  brand: { fontSize: 38, fontWeight: '900', color: '#0f172a', textAlign: 'center' },
  subtitle: { fontSize: 18, color: '#475569', textAlign: 'center' },
  greeting: { fontSize: 24, fontWeight: '800', marginBottom: 16 },
  input: { minHeight: 64, borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8, padding: 14, backgroundColor: '#ffffff', marginVertical: 12 },
  primaryButton: { minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f766e', paddingHorizontal: 16, marginVertical: 6 },
  primaryText: { color: '#ffffff', fontWeight: '800' },
  secondaryButton: { minHeight: 48, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e2e8f0', paddingHorizontal: 16, marginVertical: 6 },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e2e8f0' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 12 },
  chip: { paddingVertical: 10, paddingHorizontal: 12, backgroundColor: '#ffffff', borderWidth: 1, borderColor: '#cbd5e1', borderRadius: 8 },
  preview: { width: '100%', height: 260, borderRadius: 8, backgroundColor: '#e2e8f0' },
  cameraBox: { height: 420, borderRadius: 8, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: '#111827' },
  camera: { width: '100%', height: '100%' },
  row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  compare: { flexDirection: 'row', gap: 10 },
  beforeAfter: { flex: 1, gap: 8 },
  compareImage: { width: '100%', aspectRatio: 1, borderRadius: 8, backgroundColor: '#e2e8f0' },
  listItem: { padding: 16, borderRadius: 8, backgroundColor: '#ffffff', marginBottom: 10, borderWidth: 1, borderColor: '#e2e8f0' },
  listTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 4 },
  card: { padding: 16, borderRadius: 8, backgroundColor: '#ffffff', gap: 10 },
  empty: { color: '#64748b' },
  tabs: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 68, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', backgroundColor: '#ffffff', borderTopWidth: 1, borderTopColor: '#e2e8f0' },
  tab: { width: 52, height: 52, alignItems: 'center', justifyContent: 'center' },
  legalContent: { padding: 16, paddingBottom: 48 },
  legalText: { color: '#334155', fontSize: 14, lineHeight: 22 }
});