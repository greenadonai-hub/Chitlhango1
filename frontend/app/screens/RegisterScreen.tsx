import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Image,
} from 'react-native';
import {
  TextInput,
  Button,
  Card,
  RadioButton,
  Chip,
  HelperText,
  ActivityIndicator,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';

const USER_TYPES = [
  { value: 'property_owner', label: 'Proprietário de Imóveis', icon: 'home-account' },
  { value: 'intermediary', label: 'Intermediário/Corretor', icon: 'account-tie' },
  { value: 'client', label: 'Cliente/Arrendatário', icon: 'account-search' },
];

const DOCUMENT_TYPES = [
  { value: 'BI', label: 'BI (Bilhete de Identidade)' },
  { value: 'passport', label: 'Passaporte' },
  { value: 'dire', label: 'DIRE' },
  { value: 'carta_conducao', label: 'Carta de Condução' },
];

const PROVINCES = [
  'Maputo Cidade', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala',
  'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'
];

const LANGUAGES = [
  { value: 'portuguese', label: 'Português' },
  { value: 'english', label: 'English' },
  { value: 'french', label: 'Français' },
  { value: 'arabic', label: 'العربية' },
  { value: 'chinese', label: '中文' },
  { value: 'changana', label: 'Changana' },
  { value: 'sena', label: 'Sena' },
  { value: 'macua', label: 'Macua' },
];

export default function RegisterScreen() {
  const navigation = useNavigation<any>();
  const { register } = useAuth();
  
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    user_type: '',
    document_type: '',
    document_image: '',
    province: '',
    city: '',
    preferred_language: 'portuguese',
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Nome é obrigatório';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Telefone é obrigatório';
    }
    if (!formData.password) {
      newErrors.password = 'Senha é obrigatória';
    }
    if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Senhas não coincidem';
    }
    if (!formData.user_type) {
      newErrors.user_type = 'Tipo de usuário é obrigatório';
    }
    if ((formData.user_type === 'property_owner' || formData.user_type === 'intermediary')) {
      if (!formData.document_type) {
        newErrors.document_type = 'Tipo de documento é obrigatório';
      }
      if (!formData.document_image) {
        newErrors.document_image = 'Imagem do documento é obrigatória';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleImagePicker = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (!permissionResult.granted) {
        Alert.alert('Permissão necessária', 'Por favor, permita o acesso à galeria de fotos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets[0].base64) {
        setFormData({
          ...formData,
          document_image: result.assets[0].base64,
        });
        setErrors({ ...errors, document_image: '' });
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao selecionar imagem do documento');
    }
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      await register(formData);
      Alert.alert(
        'Sucesso!', 
        'Conta criada com sucesso. Agora você precisa assinar o contrato digital.',
        [
          { 
            text: 'OK', 
            onPress: () => navigation.navigate('Contract') 
          }
        ]
      );
    } catch (error: any) {
      Alert.alert('Erro', error.message);
    } finally {
      setLoading(false);
    }
  };

  const requiresDocument = formData.user_type === 'property_owner' || formData.user_type === 'intermediary';

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.title}>Criar Conta</Text>
              <Text style={styles.subtitle}>Junte-se à Green Property Mozambique</Text>

              {/* Basic Information */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Informações Básicas</Text>
                
                <TextInput
                  label="Nome Completo *"
                  value={formData.name}
                  onChangeText={(text) => setFormData({ ...formData, name: text })}
                  mode="outlined"
                  style={styles.input}
                  left={<TextInput.Icon icon="account" />}
                  error={!!errors.name}
                />
                <HelperText type="error" visible={!!errors.name}>
                  {errors.name}
                </HelperText>

                <TextInput
                  label="Email (Opcional)"
                  value={formData.email}
                  onChangeText={(text) => setFormData({ ...formData, email: text })}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="email-address"
                  left={<TextInput.Icon icon="email" />}
                />

                <TextInput
                  label="Telefone *"
                  value={formData.phone}
                  onChangeText={(text) => setFormData({ ...formData, phone: text })}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="phone-pad"
                  left={<TextInput.Icon icon="phone" />}
                  error={!!errors.phone}
                />
                <HelperText type="error" visible={!!errors.phone}>
                  {errors.phone}
                </HelperText>

                <TextInput
                  label="Senha *"
                  value={formData.password}
                  onChangeText={(text) => setFormData({ ...formData, password: text })}
                  mode="outlined"
                  style={styles.input}
                  secureTextEntry
                  left={<TextInput.Icon icon="lock" />}
                  error={!!errors.password}
                />
                <HelperText type="error" visible={!!errors.password}>
                  {errors.password}
                </HelperText>

                <TextInput
                  label="Confirmar Senha *"
                  value={formData.confirmPassword}
                  onChangeText={(text) => setFormData({ ...formData, confirmPassword: text })}
                  mode="outlined"
                  style={styles.input}
                  secureTextEntry
                  left={<TextInput.Icon icon="lock-check" />}
                  error={!!errors.confirmPassword}
                />
                <HelperText type="error" visible={!!errors.confirmPassword}>
                  {errors.confirmPassword}
                </HelperText>
              </View>

              {/* User Type Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tipo de Usuário *</Text>
                <RadioButton.Group
                  onValueChange={(value) => setFormData({ ...formData, user_type: value })}
                  value={formData.user_type}
                >
                  {USER_TYPES.map((type) => (
                    <View key={type.value} style={styles.radioItem}>
                      <RadioButton value={type.value} />
                      <MaterialCommunityIcons 
                        name={type.icon as any} 
                        size={24} 
                        color="#006400" 
                        style={styles.radioIcon}
                      />
                      <Text style={styles.radioLabel}>{type.label}</Text>
                    </View>
                  ))}
                </RadioButton.Group>
                <HelperText type="error" visible={!!errors.user_type}>
                  {errors.user_type}
                </HelperText>
              </View>

              {/* Document Section (for Property Owners and Intermediaries) */}
              {requiresDocument && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Verificação de Documento *</Text>
                  <Text style={styles.sectionSubtitle}>
                    Proprietários e intermediários devem enviar documento de identificação
                  </Text>

                  <Text style={styles.label}>Tipo de Documento:</Text>
                  <View style={styles.chipContainer}>
                    {DOCUMENT_TYPES.map((doc) => (
                      <Chip
                        key={doc.value}
                        selected={formData.document_type === doc.value}
                        onPress={() => setFormData({ ...formData, document_type: doc.value })}
                        style={styles.chip}
                        mode={formData.document_type === doc.value ? 'flat' : 'outlined'}
                      >
                        {doc.label}
                      </Chip>
                    ))}
                  </View>
                  <HelperText type="error" visible={!!errors.document_type}>
                    {errors.document_type}
                  </HelperText>

                  <Button
                    mode="outlined"
                    onPress={handleImagePicker}
                    style={styles.imageButton}
                    icon="camera"
                  >
                    {formData.document_image ? 'Documento Selecionado ✓' : 'Selecionar Documento'}
                  </Button>
                  {formData.document_image && (
                    <View style={styles.imagePreview}>
                      <Image
                        source={{ uri: `data:image/jpeg;base64,${formData.document_image}` }}
                        style={styles.previewImage}
                      />
                    </View>
                  )}
                  <HelperText type="error" visible={!!errors.document_image}>
                    {errors.document_image}
                  </HelperText>
                </View>
              )}

              {/* Location Section */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Localização (Opcional)</Text>
                
                <Text style={styles.label}>Província:</Text>
                <View style={styles.chipContainer}>
                  {PROVINCES.map((province) => (
                    <Chip
                      key={province}
                      selected={formData.province === province}
                      onPress={() => setFormData({ ...formData, province })}
                      style={styles.chip}
                      mode={formData.province === province ? 'flat' : 'outlined'}
                    >
                      {province}
                    </Chip>
                  ))}
                </View>

                <TextInput
                  label="Cidade/Distrito"
                  value={formData.city}
                  onChangeText={(text) => setFormData({ ...formData, city: text })}
                  mode="outlined"
                  style={styles.input}
                  left={<TextInput.Icon icon="map-marker" />}
                />
              </View>

              {/* Language Selection */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Idioma Preferido</Text>
                <View style={styles.chipContainer}>
                  {LANGUAGES.slice(0, 4).map((lang) => (
                    <Chip
                      key={lang.value}
                      selected={formData.preferred_language === lang.value}
                      onPress={() => setFormData({ ...formData, preferred_language: lang.value })}
                      style={styles.chip}
                      mode={formData.preferred_language === lang.value ? 'flat' : 'outlined'}
                    >
                      {lang.label}
                    </Chip>
                  ))}
                </View>
              </View>

              {/* Submit Button */}
              <Button
                mode="contained"
                onPress={handleSubmit}
                style={styles.submitButton}
                labelStyle={styles.submitButtonText}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  'Criar Conta'
                )}
              </Button>

              <Button
                mode="text"
                onPress={() => navigation.navigate('Login')}
                style={styles.loginButton}
                labelStyle={styles.loginButtonText}
              >
                Já tenho uma conta? Entrar
              </Button>
            </Card.Content>
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  scrollView: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    elevation: 4,
    borderRadius: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#006400',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    textAlign: 'center',
    marginBottom: 24,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#666666',
    marginBottom: 16,
    fontStyle: 'italic',
  },
  input: {
    marginBottom: 8,
  },
  radioItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  radioIcon: {
    marginLeft: 8,
    marginRight: 12,
  },
  radioLabel: {
    fontSize: 16,
    color: '#333333',
    flex: 1,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  imageButton: {
    marginTop: 8,
    marginBottom: 8,
    borderColor: '#006400',
  },
  imagePreview: {
    alignItems: 'center',
    marginTop: 8,
  },
  previewImage: {
    width: 200,
    height: 150,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  submitButton: {
    backgroundColor: '#006400',
    paddingVertical: 8,
    borderRadius: 25,
    marginTop: 16,
    marginBottom: 16,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  loginButton: {
    marginTop: 8,
  },
  loginButtonText: {
    color: '#006400',
    fontSize: 14,
  },
});