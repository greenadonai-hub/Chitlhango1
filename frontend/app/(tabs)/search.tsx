import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import {
  Searchbar,
  Card,
  Chip,
  Button,
  TextInput,
  SegmentedButtons,
  Switch,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
// Conditional import for maps - only on native platforms
let MapView: any = null;
let Marker: any = null;  
let Circle: any = null;

if (Platform.OS !== 'web') {
  try {
    const Maps = require('react-native-maps');
    MapView = Maps.default;
    Marker = Maps.Marker;
    Circle = Maps.Circle;
  } catch (error) {
    console.log('Maps not available:', error);
  }
}
import axios from 'axios';

const PROVINCES = [
  'Maputo Cidade', 'Maputo Província', 'Gaza', 'Inhambane', 'Sofala',
  'Manica', 'Tete', 'Zambézia', 'Nampula', 'Cabo Delgado', 'Niassa'
];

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
  { key: 'other', label: 'Outro', icon: 'home-outline' },
];

const CONDITIONS = [
  { key: 'new', label: 'Novo' },
  { key: 'used', label: 'Usado' },
  { key: 'under_construction', label: 'Em Construção' },
];

interface SearchFilters {
  query: string;
  listingType: string;
  province: string;
  propertyTypes: string[];
  conditions: string[];
  priceRange: { min: string; max: string };
  bedrooms: string;
  bathrooms: string;
  useLocation: boolean;
  location: { latitude: number; longitude: number } | null;
  radius: number;
  sortBy: string;
}

export default function SearchScreen() {
  const [filters, setFilters] = useState<SearchFilters>({
    query: '',
    listingType: '',
    province: '',
    propertyTypes: [],
    conditions: [],
    priceRange: { min: '', max: '' },
    bedrooms: '',
    bathrooms: '',
    useLocation: false,
    location: null,
    radius: 10,
    sortBy: 'created_at',
  });

  const [districts, setDistricts] = useState<string[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [locationPermission, setLocationPermission] = useState<boolean | null>(null);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    requestLocationPermission();
  }, []);

  useEffect(() => {
    if (filters.province) {
      loadDistricts();
    }
  }, [filters.province]);

  const requestLocationPermission = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      setLocationPermission(status === 'granted');
      
      if (status === 'granted') {
        const location = await Location.getCurrentPositionAsync({});
        setFilters(prev => ({
          ...prev,
          location: {
            latitude: location.coords.latitude,
            longitude: location.coords.longitude,
          }
        }));
      }
    } catch (error) {
      console.error('Error requesting location permission:', error);
      setLocationPermission(false);
    }
  };

  const loadDistricts = async () => {
    try {
      const response = await axios.get(`/districts/${encodeURIComponent(filters.province)}`);
      setDistricts(response.data.districts);
    } catch (error) {
      console.error('Error loading districts:', error);
    }
  };

  const togglePropertyType = (type: string) => {
    if (filters.propertyTypes.includes(type)) {
      setFilters(prev => ({
        ...prev,
        propertyTypes: prev.propertyTypes.filter(t => t !== type)
      }));
    } else {
      setFilters(prev => ({
        ...prev,
        propertyTypes: [...prev.propertyTypes, type]
      }));
    }
  };

  const toggleCondition = (condition: string) => {
    if (filters.conditions.includes(condition)) {
      setFilters(prev => ({
        ...prev,
        conditions: prev.conditions.filter(c => c !== condition)
      }));
    } else {
      setFilters(prev => ({
        ...prev,
        conditions: [...prev.conditions, condition]
      }));
    }
  };

  const handleSearch = async () => {
    setSearching(true);
    try {
      const searchParams: any = {};
      
      if (filters.province) searchParams.province = filters.province;
      if (selectedDistrict) searchParams.district = selectedDistrict;
      if (filters.listingType) searchParams.listing_type = filters.listingType;
      if (filters.propertyTypes.length > 0) {
        searchParams.property_type = filters.propertyTypes[0]; // API accepts single type for now
      }
      if (filters.priceRange.min) searchParams.min_price = parseFloat(filters.priceRange.min);
      if (filters.priceRange.max) searchParams.max_price = parseFloat(filters.priceRange.max);
      if (filters.bedrooms) searchParams.bedrooms = parseInt(filters.bedrooms);
      if (filters.bathrooms) searchParams.bathrooms = parseInt(filters.bathrooms);
      if (filters.conditions.length > 0) {
        searchParams.condition = filters.conditions[0]; // API accepts single condition for now
      }
      
      // Location-based search
      if (filters.useLocation && filters.location) {
        searchParams.near_lat = filters.location.latitude;
        searchParams.near_lng = filters.location.longitude;
        searchParams.radius_km = filters.radius;
      }
      
      searchParams.sort_by = filters.sortBy;
      searchParams.limit = 50;

      const response = await axios.get('/properties', { params: searchParams });
      setSearchResults(response.data);
      
      Alert.alert(
        'Resultados da Pesquisa', 
        `Encontradas ${response.data.length} propriedades`
      );
    } catch (error) {
      console.error('Error searching properties:', error);
      Alert.alert('Erro', 'Erro ao pesquisar propriedades');
    } finally {
      setSearching(false);
    }
  };

  const clearFilters = () => {
    setFilters({
      query: '',
      listingType: '',
      province: '',
      propertyTypes: [],
      conditions: [],
      priceRange: { min: '', max: '' },
      bedrooms: '',
      bathrooms: '',
      useLocation: false,
      location: filters.location, // Keep location data
      radius: 10,
      sortBy: 'created_at',
    });
    setSelectedDistrict('');
    setSearchResults([]);
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
        {/* Search Bar */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Busca Geral</Text>
            <Searchbar
              placeholder="Digite palavras-chave..."
              onChangeText={(text) => setFilters(prev => ({ ...prev, query: text }))}
              value={filters.query}
              style={styles.searchbar}
              iconColor="#006400"
            />
          </Card.Content>
        </Card>

        {/* Listing Type */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Tipo de Negócio</Text>
            <SegmentedButtons
              value={filters.listingType}
              onValueChange={(value) => setFilters(prev => ({ ...prev, listingType: value }))}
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
          </Card.Content>
        </Card>

        {/* Location */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Localização</Text>
            
            {/* Location-based Search Toggle */}
            <View style={styles.switchRow}>
              <MaterialCommunityIcons name="map-marker-radius" size={24} color="#006400" />
              <View style={styles.switchContent}>
                <Text style={styles.switchLabel}>Pesquisar próximo à minha localização</Text>
                <Text style={styles.switchSubtext}>
                  {locationPermission ? 'Permissão concedida' : 'Permissão necessária'}
                </Text>
              </View>
              <Switch
                value={filters.useLocation}
                onValueChange={(value) => {
                  if (value && !locationPermission) {
                    requestLocationPermission();
                  }
                  setFilters(prev => ({ ...prev, useLocation: value }));
                }}
                disabled={!locationPermission}
              />
            </View>

            {filters.useLocation && filters.location && (
              <View style={styles.locationSection}>
                <Text style={styles.label}>Raio de pesquisa: {filters.radius}km</Text>
                <TextInput
                  label="Raio (km)"
                  value={filters.radius.toString()}
                  onChangeText={(text) => setFilters(prev => ({ ...prev, radius: parseInt(text) || 10 }))}
                  mode="outlined"
                  style={styles.radiusInput}
                  keyboardType="numeric"
                />
                
                {Platform.OS !== 'web' && (
                  <View style={styles.mapContainer}>
                    <MapView
                      style={styles.map}
                      region={{
                        latitude: filters.location.latitude,
                        longitude: filters.location.longitude,
                        latitudeDelta: 0.0922,
                        longitudeDelta: 0.0421,
                      }}
                    >
                      <Marker
                        coordinate={filters.location}
                        title="Sua Localização"
                        pinColor="#006400"
                      />
                      <Circle
                        center={filters.location}
                        radius={filters.radius * 1000} // Convert km to meters
                        strokeColor="#006400"
                        fillColor="rgba(0, 100, 0, 0.1)"
                      />
                    </MapView>
                  </View>
                )}
              </View>
            )}

            <Text style={styles.label}>Província:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
              {PROVINCES.map((province) => (
                <Chip
                  key={province}
                  selected={filters.province === province}
                  onPress={() => {
                    setFilters(prev => ({ 
                      ...prev, 
                      province: prev.province === province ? '' : province 
                    }));
                    setSelectedDistrict('');
                  }}
                  style={styles.chip}
                  mode={filters.province === province ? 'flat' : 'outlined'}
                >
                  {province}
                </Chip>
              ))}
            </ScrollView>

            {filters.province && districts.length > 0 && (
              <>
                <Text style={styles.label}>Distrito:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.horizontalScroll}>
                  {districts.map((district) => (
                    <Chip
                      key={district}
                      selected={selectedDistrict === district}
                      onPress={() => setSelectedDistrict(selectedDistrict === district ? '' : district)}
                      style={styles.chip}
                      mode={selectedDistrict === district ? 'flat' : 'outlined'}
                    >
                      {district}
                    </Chip>
                  ))}
                </ScrollView>
              </>
            )}
          </Card.Content>
        </Card>

        {/* Property Type */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Tipo de Imóvel</Text>
            <View style={styles.chipContainer}>
              {PROPERTY_TYPES.map((type) => (
                <Chip
                  key={type.key}
                  selected={filters.propertyTypes.includes(type.key)}
                  onPress={() => togglePropertyType(type.key)}
                  style={styles.chip}
                  icon={type.icon as any}
                  mode={filters.propertyTypes.includes(type.key) ? 'flat' : 'outlined'}
                >
                  {type.label}
                </Chip>
              ))}
            </View>
          </Card.Content>
        </Card>

        {/* Price Range */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Faixa de Preço (MZN)</Text>
            <View style={styles.priceRow}>
              <TextInput
                label="Preço Mínimo"
                value={filters.priceRange.min}
                onChangeText={(text) => setFilters(prev => ({ 
                  ...prev, 
                  priceRange: { ...prev.priceRange, min: text } 
                }))}
                mode="outlined"
                style={styles.priceInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="currency-mzn" />}
              />
              <TextInput
                label="Preço Máximo"
                value={filters.priceRange.max}
                onChangeText={(text) => setFilters(prev => ({ 
                  ...prev, 
                  priceRange: { ...prev.priceRange, max: text } 
                }))}
                mode="outlined"
                style={styles.priceInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="currency-mzn" />}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Features */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Características</Text>
            <View style={styles.featureRow}>
              <TextInput
                label="Quartos"
                value={filters.bedrooms}
                onChangeText={(text) => setFilters(prev => ({ ...prev, bedrooms: text }))}
                mode="outlined"
                style={styles.featureInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="bed" />}
              />
              <TextInput
                label="Banheiros"
                value={filters.bathrooms}
                onChangeText={(text) => setFilters(prev => ({ ...prev, bathrooms: text }))}
                mode="outlined"
                style={styles.featureInput}
                keyboardType="numeric"
                left={<TextInput.Icon icon="shower" />}
              />
            </View>
          </Card.Content>
        </Card>

        {/* Condition & Sorting */}
        <Card style={styles.card}>
          <Card.Content>
            <Text style={styles.sectionTitle}>Estado e Ordenação</Text>
            
            <Text style={styles.label}>Estado do Imóvel:</Text>
            <View style={styles.chipContainer}>
              {CONDITIONS.map((condition) => (
                <Chip
                  key={condition.key}
                  selected={filters.conditions.includes(condition.key)}
                  onPress={() => toggleCondition(condition.key)}
                  style={styles.chip}
                  mode={filters.conditions.includes(condition.key) ? 'flat' : 'outlined'}
                >
                  {condition.label}
                </Chip>
              ))}
            </View>

            <Text style={styles.label}>Ordenar por:</Text>
            <SegmentedButtons
              value={filters.sortBy}
              onValueChange={(value) => setFilters(prev => ({ ...prev, sortBy: value }))}
              buttons={[
                {
                  value: 'created_at',
                  label: 'Mais Recente',
                  icon: 'clock',
                },
                {
                  value: 'price',
                  label: 'Preço',
                  icon: 'currency-mzn',
                },
                {
                  value: 'views',
                  label: 'Mais Visto',
                  icon: 'eye',
                },
              ]}
            />
          </Card.Content>
        </Card>

        {/* Search Results Summary */}
        {searchResults.length > 0 && (
          <Card style={styles.card}>
            <Card.Content>
              <Text style={styles.sectionTitle}>Resultados da Pesquisa</Text>
              <Text style={styles.resultsText}>
                {searchResults.length} propriedades encontradas
              </Text>
              
              {searchResults.slice(0, 3).map((property) => (
                <View key={property.id} style={styles.resultItem}>
                  <Text style={styles.resultTitle}>{property.title}</Text>
                  <Text style={styles.resultLocation}>
                    {property.district}, {property.province}
                  </Text>
                  <Text style={styles.resultPrice}>
                    {new Intl.NumberFormat('pt-MZ', {
                      style: 'currency',
                      currency: property.currency,
                    }).format(property.price)}
                  </Text>
                </View>
              ))}
              
              {searchResults.length > 3 && (
                <Text style={styles.moreResults}>
                  E mais {searchResults.length - 3} propriedades...
                </Text>
              )}
            </Card.Content>
          </Card>
        )}

        {/* Action Buttons */}
        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={handleSearch}
            style={styles.searchButton}
            labelStyle={styles.searchButtonText}
            icon="magnify"
            loading={searching}
            disabled={searching}
          >
            Pesquisar Propriedades
          </Button>
          
          <Button
            mode="outlined"
            onPress={clearFilters}
            style={styles.clearButton}
            labelStyle={styles.clearButtonText}
            icon="filter-remove"
          >
            Limpar Filtros
          </Button>
        </View>

        {/* AI Search Suggestion */}
        <Card style={[styles.card, styles.aiCard]}>
          <Card.Content>
            <View style={styles.aiHeader}>
              <MaterialCommunityIcons name="robot" size={24} color="#006400" />
              <Text style={styles.aiTitle}>Pesquisa Inteligente</Text>
            </View>
            <Text style={styles.aiDescription}>
              Nossa IA pode ajudar a encontrar imóveis personalizados com base nas suas preferências e histórico.
            </Text>
            <Button
              mode="outlined"
              onPress={() => Alert.alert('IA', 'Funcionalidade de IA personalizada será implementada na próxima fase')}
              style={styles.aiButton}
              labelStyle={styles.aiButtonText}
              icon="robot"
            >
              Pesquisar com IA
            </Button>
          </Card.Content>
        </Card>
      </ScrollView>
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
    borderRadius: 12,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 12,
  },
  searchbar: {
    backgroundColor: '#F5F5F5',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
    marginTop: 8,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  switchContent: {
    flex: 1,
    marginLeft: 12,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  switchSubtext: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  locationSection: {
    marginTop: 16,
  },
  radiusInput: {
    marginBottom: 12,
  },
  mapContainer: {
    height: 200,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: 8,
  },
  map: {
    flex: 1,
  },
  horizontalScroll: {
    paddingVertical: 4,
  },
  chipContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    marginRight: 8,
    marginBottom: 8,
  },
  priceRow: {
    flexDirection: 'row',
    gap: 12,
  },
  priceInput: {
    flex: 1,
  },
  featureRow: {
    flexDirection: 'row',
    gap: 12,
  },
  featureInput: {
    flex: 1,
  },
  buttonContainer: {
    marginVertical: 16,
  },
  searchButton: {
    backgroundColor: '#006400',
    paddingVertical: 8,
    borderRadius: 25,
    marginBottom: 12,
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  clearButton: {
    borderColor: '#666666',
    borderRadius: 25,
    paddingVertical: 8,
  },
  clearButtonText: {
    color: '#666666',
    fontSize: 14,
  },
  resultsText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#006400',
    marginBottom: 12,
  },
  resultItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
  },
  resultLocation: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  resultPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#006400',
    marginTop: 2,
  },
  moreResults: {
    fontSize: 12,
    color: '#666666',
    marginTop: 8,
    fontStyle: 'italic',
  },
  aiCard: {
    backgroundColor: '#F0F8F0',
    borderColor: '#006400',
    borderWidth: 1,
  },
  aiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  aiTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#006400',
    marginLeft: 8,
  },
  aiDescription: {
    fontSize: 14,
    color: '#333333',
    lineHeight: 20,
    marginBottom: 16,
  },
  aiButton: {
    borderColor: '#006400',
    borderRadius: 20,
  },
  aiButtonText: {
    color: '#006400',
    fontSize: 14,
  },
});