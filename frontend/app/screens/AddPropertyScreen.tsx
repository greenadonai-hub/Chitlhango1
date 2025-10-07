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
  Chip,
  SegmentedButtons,
  ActivityIndicator,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const PROPERTY_TYPES = [
  { key: 'apartment', label: 'Apartamento', icon: 'apartment' },
  { key: 'vivenda', label: 'Vivenda', icon: 'home' },
  { key: 'hotel', label: 'Hotel', icon: 'bed' },
  { key: 'office', label: 'Escritório', icon: 'office-building' },
  { key: 'shop', label: 'Loja', icon: 'store' },
  { key: 'warehouse', label: 'Armazém', icon: 'warehouse' },
  { key: 'cowork', label: 'Cowork', icon: 'domain' },
  { key: 'machamba', label: 'Machamba', icon: 'nature' },
  { key: 'terrain', label: 'Terreno', icon: 'map-marker-outline' },
  { key: 'tabacaria', label: 'Tabacaria', icon: 'store' },
  { key: 'mine', label: 'Mina', icon: 'pickaxe' },
  { key: 'commercial_complex', label: 'Complexo Comercial', icon: 'city' },
  { key: 'building', label: 'Prédio', icon: 'office-building-outline' },
  { key: 'studio', label: 'Estúdio', icon: 'home-variant' },
  { key: 'other', label: 'Outro', icon: 'home-outline' },
];

const CONDITIONS = [
  { key: 'new', label: 'Novo' },
  { key: 'used', label: 'Usado' },
  { key: 'under_construction', label: 'Em Construção' },
];

const PROVINCES = [
  'Maputo Cidade', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala',
  'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'
];

export default function AddPropertyScreen() {
  const { user } = useAuth();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    property_type: '',
    listing_type: '',
    price: '',
    province: '',
    district: '',
    neighborhood: '',
    address: '',
    bedrooms: '',
    bathrooms: '',
    area_sqm: '',
    condition: '',
    images: [] as string[],
    amenities: [] as string[],
  });
  
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [generatingDescription, setGeneratingDescription] = useState(false);

  const validateForm = () => {
    const newErrors: { [key: string]: string } = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Título é obrigatório';
    }
    if (!formData.description.trim()) {
      newErrors.description = 'Descrição é obrigatória';
    }
    if (!formData.property_type) {
      newErrors.property_type = 'Tipo de propriedade é obrigatório';
    }
    if (!formData.listing_type) {
      newErrors.listing_type = 'Tipo de negócio é obrigatório';
    }
    if (!formData.price || isNaN(parseFloat(formData.price))) {
      newErrors.price = 'Preço válido é obrigatório';
    }
    if (!formData.province) {
      newErrors.province = 'Província é obrigatória';
    }
    if (!formData.district.trim()) {
      newErrors.district = 'Distrito é obrigatório';
    }
    if (!formData.condition) {
      newErrors.condition = 'Estado do imóvel é obrigatório';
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
        allowsMultipleSelection: true,
        aspect: [4, 3],
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets) {
        const newImages = result.assets
          .filter(asset => asset.base64)
          .map(asset => asset.base64!)
          .slice(0, 5 - formData.images.length); // Limit to 5 total images

        setFormData({
          ...formData,
          images: [...formData.images, ...newImages],
        });
      }
    } catch (error) {
      Alert.alert('Erro', 'Erro ao selecionar imagens');
    }
  };

  const removeImage = (index: number) => {
    const newImages = formData.images.filter((_, i) => i !== index);
    setFormData({ ...formData, images: newImages });
  };

  const generateDescription = async () => {
    if (!formData.property_type || !formData.province) {
      Alert.alert('Informação Necessária', 'Por favor, selecione o tipo de propriedade e província primeiro.');
      return;
    }

    setGeneratingDescription(true);
    try {
      const response = await axios.get('/ai/generate-description', {
        params: {
          property_type: formData.property_type,
          location: `${formData.district || 'Distrito'}, ${formData.province}`,
          bedrooms: formData.bedrooms ? parseInt(formData.bedrooms) : undefined,
          price: formData.price ? parseFloat(formData.price) : undefined,
        },
      });

      if (response.data.description) {
        setFormData({ ...formData, description: response.data.description });
        setErrors({ ...errors, description: '' });
      }
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível gerar descrição automática');
    } finally {
      setGeneratingDescription(false);
    }
  };

  const handleSubmit = async () => {
    if (!user) {
      Alert.alert('Erro', 'Usuário não autenticado');
      return;
    }

    if (user.user_type !== 'property_owner') {
      Alert.alert('Erro', 'Apenas proprietários podem adicionar propriedades');
      return;
    }

    if (!user.contract_signed) {
      Alert.alert('Contrato Pendente', 'Por favor, assine seu contrato digital antes de adicionar propriedades');
      return;
    }

    if (!validateForm()) return;

    setLoading(true);
    try {
      const propertyData = {
        ...formData,
        price: parseFloat(formData.price),
        bedrooms: formData.bedrooms ? parseInt(formData.bedrooms) : undefined,
        bathrooms: formData.bathrooms ? parseInt(formData.bathrooms) : undefined,
        area_sqm: formData.area_sqm ? parseFloat(formData.area_sqm) : undefined,
      };

      const response = await axios.post('/properties', propertyData, {
        params: {
          owner_id: user.id,
        },
      });

      if (response.status === 200) {
        Alert.alert(
          'Sucesso!',
          'Propriedade adicionada com sucesso. Ela passará por verificação antes de ser publicada.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setFormData({
                  title: '',
                  description: '',
                  property_type: '',
                  listing_type: '',
                  price: '',
                  province: '',
                  district: '',
                  neighborhood: '',
                  address: '',
                  bedrooms: '',
                  bathrooms: '',
                  area_sqm: '',
                  condition: '',
                  images: [],
                  amenities: [],
                });
              },
            },
          ]
        );
      }
    } catch (error: any) {
      Alert.alert('Erro', error.response?.data?.detail || 'Erro ao adicionar propriedade');
    } finally {
      setLoading(false);
    }
  };

  if (user?.user_type !== 'property_owner') {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.restrictedContainer}>
          <MaterialCommunityIcons name="lock" size={60} color="#ccc" />
          <Text style={styles.restrictedTitle}>Acesso Restrito</Text>
          <Text style={styles.restrictedText}>
            Apenas proprietários de imóveis podem adicionar propriedades.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!user?.contract_signed) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.restrictedContainer}>
          <MaterialCommunityIcons name="file-document" size={60} color="#FF9800" />
          <Text style={styles.restrictedTitle}>Contrato Pendente</Text>
          <Text style={styles.restrictedText}>
            Por favor, assine seu contrato digital antes de adicionar propriedades.
          </Text>
          <Button
            mode="contained"
            onPress={() => Alert.alert('Contrato', 'Navegue para o seu perfil para assinar o contrato')}
            style={styles.contractButton}
          >
            Ir para Contrato
          </Button>
        </View>
      </SafeAreaView>
    );
  }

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
              <Text style={styles.title}>Adicionar Propriedade</Text>
              <Text style={styles.subtitle}>Preencha as informações da sua propriedade</Text>

              {/* Basic Information */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Informações Básicas</Text>
                
                <TextInput
                  label="Título da Propriedade *"
                  value={formData.title}
                  onChangeText={(text) => setFormData({ ...formData, title: text })}
                  mode="outlined"
                  style={styles.input}
                  error={!!errors.title}
                />
                {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}

                <View style={styles.descriptionContainer}>
                  <TextInput
                    label="Descrição *"
                    value={formData.description}
                    onChangeText={(text) => setFormData({ ...formData, description: text })}
                    mode="outlined"
                    style={styles.input}
                    multiline
                    numberOfLines={4}
                    error={!!errors.description}
                  />
                  <Button
                    mode="outlined"
                    onPress={generateDescription}
                    style={styles.aiButton}
                    loading={generatingDescription}
                    disabled={generatingDescription}
                    icon="robot"
                  >
                    Gerar com IA
                  </Button>
                </View>
                {errors.description && <Text style={styles.errorText}>{errors.description}</Text>}
              </View>

              {/* Property Type */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tipo de Propriedade *</Text>
                <View style={styles.chipContainer}>
                  {PROPERTY_TYPES.map((type) => (
                    <Chip
                      key={type.key}
                      selected={formData.property_type === type.key}
                      onPress={() => setFormData({ ...formData, property_type: type.key })}
                      style={styles.chip}
                      icon={type.icon as any}
                      mode={formData.property_type === type.key ? 'flat' : 'outlined'}
                    >
                      {type.label}
                    </Chip>
                  ))}
                </View>
                {errors.property_type && <Text style={styles.errorText}>{errors.property_type}</Text>}
              </View>

              {/* Listing Type */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Tipo de Negócio *</Text>
                <SegmentedButtons
                  value={formData.listing_type}
                  onValueChange={(value) => setFormData({ ...formData, listing_type: value })}
                  buttons={[
                    {
                      value: 'rent',
                      label: 'Arrendamento',
                      icon: 'key',
                    },
                    {
                      value: 'sale',
                      label: 'Venda',
                      icon: 'home-export-outline',
                    },
                  ]}
                />
                {errors.listing_type && <Text style={styles.errorText}>{errors.listing_type}</Text>}
              </View>

              {/* Price */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Preço *</Text>
                <TextInput
                  label="Preço (MZN)"
                  value={formData.price}
                  onChangeText={(text) => setFormData({ ...formData, price: text })}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="numeric"
                  left={<TextInput.Icon icon="currency-mzn" />}
                  error={!!errors.price}
                />
                {errors.price && <Text style={styles.errorText}>{errors.price}</Text>}
              </View>

              {/* Location */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Localização *</Text>
                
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
                {errors.province && <Text style={styles.errorText}>{errors.province}</Text>}

                <TextInput
                  label="Distrito *"
                  value={formData.district}
                  onChangeText={(text) => setFormData({ ...formData, district: text })}
                  mode="outlined"
                  style={styles.input}
                  error={!!errors.district}
                />
                {errors.district && <Text style={styles.errorText}>{errors.district}</Text>}

                <TextInput
                  label="Bairro (Opcional)"
                  value={formData.neighborhood}
                  onChangeText={(text) => setFormData({ ...formData, neighborhood: text })}
                  mode="outlined"
                  style={styles.input}
                />

                <TextInput
                  label="Endereço Completo (Opcional)"
                  value={formData.address}
                  onChangeText={(text) => setFormData({ ...formData, address: text })}
                  mode="outlined"
                  style={styles.input}
                  multiline
                />
              </View>

              {/* Features */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Características</Text>
                <View style={styles.featureRow}>
                  <TextInput
                    label="Quartos"
                    value={formData.bedrooms}
                    onChangeText={(text) => setFormData({ ...formData, bedrooms: text })}
                    mode="outlined"
                    style={styles.featureInput}
                    keyboardType="numeric"
                    left={<TextInput.Icon icon="bed" />}
                  />
                  <TextInput
                    label="Banheiros"
                    value={formData.bathrooms}
                    onChangeText={(text) => setFormData({ ...formData, bathrooms: text })}
                    mode="outlined"
                    style={styles.featureInput}
                    keyboardType="numeric"
                    left={<TextInput.Icon icon="shower" />}
                  />
                </View>

                <TextInput
                  label="Área (m²)"
                  value={formData.area_sqm}
                  onChangeText={(text) => setFormData({ ...formData, area_sqm: text })}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="numeric"
                  left={<TextInput.Icon icon="ruler-square" />}
                />
              </View>

              {/* Condition */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Estado do Imóvel *</Text>
                <View style={styles.chipContainer}>
                  {CONDITIONS.map((condition) => (
                    <Chip
                      key={condition.key}
                      selected={formData.condition === condition.key}
                      onPress={() => setFormData({ ...formData, condition: condition.key })}
                      style={styles.chip}
                      mode={formData.condition === condition.key ? 'flat' : 'outlined'}
                    >
                      {condition.label}
                    </Chip>
                  ))}
                </View>
                {errors.condition && <Text style={styles.errorText}>{errors.condition}</Text>}
              </View>

              {/* Images */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Imagens da Propriedade</Text>
                <Text style={styles.sectionSubtitle}>
                  Adicione até 5 imagens para mostrar sua propriedade
                </Text>

                <Button
                  mode="outlined"
                  onPress={handleImagePicker}
                  style={styles.imageButton}
                  icon="camera"
                  disabled={formData.images.length >= 5}
                >
                  {formData.images.length >= 5 
                    ? 'Limite de 5 imagens atingido' 
                    : `Selecionar Imagens (${formData.images.length}/5)`
                  }
                </Button>

                {formData.images.length > 0 && (
                  <View style={styles.imageGrid}>
                    {formData.images.map((image, index) => (
                      <View key={index} style={styles.imageContainer}>
                        <Image
                          source={{ uri: `data:image/jpeg;base64,${image}` }}
                          style={styles.previewImage}
                        />
                        <Button
                          mode="text"
                          onPress={() => removeImage(index)}
                          style={styles.removeButton}
                          labelStyle={styles.removeButtonText}
                          icon="close"
                        >
                          Remover
                        </Button>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* Submit Button */}
              <Button
                mode="contained"
                onPress={handleSubmit}
                style={styles.submitButton}
                labelStyle={styles.submitButtonText}
                disabled={loading}
                icon="home-plus"
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  'Adicionar Propriedade'
                )}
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
  restrictedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  restrictedTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666666',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  restrictedText: {
    fontSize: 16,
    color: '#666666',
    textAlign: 'center',
    lineHeight: 24,
  },
  contractButton: {
    backgroundColor: '#006400',
    marginTop: 20,
    borderRadius: 20,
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
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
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
  descriptionContainer: {
    position: 'relative',
  },
  aiButton: {
    marginTop: 8,
    borderColor: '#006400',
    alignSelf: 'flex-end',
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
  featureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  featureInput: {
    flex: 1,
  },
  imageButton: {
    marginBottom: 16,
    borderColor: '#006400',
  },
  imageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  imageContainer: {
    alignItems: 'center',
  },
  previewImage: {
    width: 100,
    height: 80,
    borderRadius: 8,
    resizeMode: 'cover',
  },
  removeButton: {
    marginTop: 4,
  },
  removeButtonText: {
    fontSize: 12,
    color: '#D32F2F',
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: -4,
    marginBottom: 8,
    marginLeft: 12,
  },
  submitButton: {
    backgroundColor: '#006400',
    paddingVertical: 8,
    borderRadius: 25,
    marginTop: 16,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});