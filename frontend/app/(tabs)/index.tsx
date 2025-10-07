import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  Image,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Dimensions,
} from 'react-native';
import {
  Card,
  Searchbar,
  Chip,
  FAB,
  ActivityIndicator,
  Button,
  IconButton,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const { width } = Dimensions.get('window');

interface Property {
  id: string;
  title: string;
  description: string;
  property_type: string;
  listing_type: string;
  price: number;
  currency: string;
  province: string;
  district: string;
  neighborhood?: string;
  bedrooms?: number;
  bathrooms?: number;
  area_sqm?: number;
  condition: string;
  images: string[];
  views: number;
  favorites: number;
  distance_km?: number;
  created_at: string;
}

const PROPERTY_TYPE_ICONS: { [key: string]: keyof typeof MaterialCommunityIcons.glyphMap } = {
  apartment: 'apartment',
  vivenda: 'home',
  hotel: 'bed',
  office: 'office-building',
  shop: 'store',
  warehouse: 'warehouse',
  cowork: 'domain',
  machamba: 'nature',
  terrain: 'map-marker-outline',
  tabacaria: 'store',
  mine: 'pickaxe',
  commercial_complex: 'city',
  building: 'office-building-outline',
  studio: 'home-variant',
  other: 'home-outline',
};

export default function HomeScreen() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [favoriteProperties, setFavoriteProperties] = useState<Set<string>>(new Set());

  const filters = [
    { key: 'rent', label: 'Arrendamento', icon: 'key' },
    { key: 'sale', label: 'Venda', icon: 'home-export-outline' },
    { key: 'apartment', label: 'Apartamentos', icon: 'apartment' },
    { key: 'vivenda', label: 'Vivendas', icon: 'home' },
    { key: 'maputo', label: 'Maputo', icon: 'map-marker' },
  ];

  useEffect(() => {
    loadProperties();
  }, [selectedFilters]);

  const loadProperties = async () => {
    setLoading(true);
    try {
      const params: any = {};
      
      // Apply filters
      if (selectedFilters.includes('rent')) params.listing_type = 'rent';
      if (selectedFilters.includes('sale')) params.listing_type = 'sale';
      if (selectedFilters.includes('apartment')) params.property_type = 'apartment';
      if (selectedFilters.includes('vivenda')) params.property_type = 'vivenda';
      if (selectedFilters.includes('maputo')) params.province = 'Maputo Cidade';

      const response = await axios.get('/properties', { params });
      setProperties(response.data);
    } catch (error) {
      console.error('Error loading properties:', error);
      Alert.alert('Erro', 'Não foi possível carregar as propriedades');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadProperties();
    setRefreshing(false);
  };

  const toggleFilter = (filterKey: string) => {
    if (selectedFilters.includes(filterKey)) {
      setSelectedFilters(selectedFilters.filter(f => f !== filterKey));
    } else {
      setSelectedFilters([...selectedFilters, filterKey]);
    }
  };

  const toggleFavorite = async (propertyId: string) => {
    if (!user) {
      Alert.alert('Login Necessário', 'Faça login para favoritar propriedades');
      return;
    }

    try {
      await axios.post(`/properties/${propertyId}/favorite?user_id=${user.id}`);
      
      const newFavorites = new Set(favoriteProperties);
      if (newFavorites.has(propertyId)) {
        newFavorites.delete(propertyId);
      } else {
        newFavorites.add(propertyId);
      }
      setFavoriteProperties(newFavorites);
      
      // Update the local property data
      setProperties(prev => prev.map(prop => {
        if (prop.id === propertyId) {
          return {
            ...prop,
            favorites: newFavorites.has(propertyId) ? prop.favorites + 1 : prop.favorites - 1
          };
        }
        return prop;
      }));
    } catch (error) {
      console.error('Error toggling favorite:', error);
      Alert.alert('Erro', 'Não foi possível atualizar favoritos');
    }
  };

  const formatPrice = (price: number, currency: string) => {
    return new Intl.NumberFormat('pt-MZ', {
      style: 'currency',
      currency: currency,
      minimumFractionDigits: 0,
    }).format(price);
  };

  const getPropertyTypeLabel = (type: string) => {
    const labels: { [key: string]: string } = {
      apartment: 'Apartamento',
      vivenda: 'Vivenda',
      hotel: 'Hotel',
      office: 'Escritório',
      shop: 'Loja',
      warehouse: 'Armazém',
      cowork: 'Cowork',
      machamba: 'Machamba',
      terrain: 'Terreno',
      tabacaria: 'Tabacaria',
      mine: 'Mina',
      commercial_complex: 'Complexo Comercial',
      building: 'Prédio',
      studio: 'Estúdio',
      other: 'Outro',
    };
    return labels[type] || type;
  };

  const renderProperty = ({ item }: { item: Property }) => (
    <TouchableOpacity style={styles.propertyContainer}>
      <Card style={styles.propertyCard}>
        <View style={styles.propertyImageContainer}>
          {item.images && item.images.length > 0 ? (
            <Image
              source={{ uri: `data:image/jpeg;base64,${item.images[0]}` }}
              style={styles.propertyImage}
            />
          ) : (
            <View style={styles.noImage}>
              <MaterialCommunityIcons
                name={PROPERTY_TYPE_ICONS[item.property_type] || 'home-outline'}
                size={40}
                color="#006400"
              />
            </View>
          )}
          
          <View style={styles.imageOverlay}>
            <View style={styles.priceTag}>
              <Text style={styles.priceText}>
                {formatPrice(item.price, item.currency)}
              </Text>
            </View>
            
            <TouchableOpacity 
              style={styles.favoriteButton}
              onPress={() => toggleFavorite(item.id)}
            >
              <MaterialCommunityIcons
                name={favoriteProperties.has(item.id) ? 'heart' : 'heart-outline'}
                size={24}
                color={favoriteProperties.has(item.id) ? '#FF4444' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>

          {item.distance_km && (
            <View style={styles.distanceTag}>
              <MaterialCommunityIcons name="map-marker-distance" size={12} color="#FFFFFF" />
              <Text style={styles.distanceText}>{item.distance_km}km</Text>
            </View>
          )}
        </View>
        
        <Card.Content style={styles.propertyContent}>
          <View style={styles.propertyHeader}>
            <Text style={styles.propertyTitle} numberOfLines={2}>
              {item.title}
            </Text>
            <View style={styles.propertyType}>
              <MaterialCommunityIcons
                name={PROPERTY_TYPE_ICONS[item.property_type] || 'home-outline'}
                size={14}
                color="#006400"
              />
              <Text style={styles.propertyTypeText}>
                {getPropertyTypeLabel(item.property_type)}
              </Text>
            </View>
          </View>

          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker" size={14} color="#666" />
            <Text style={styles.locationText}>
              {item.neighborhood ? `${item.neighborhood}, ` : ''}{item.district}, {item.province}
            </Text>
          </View>

          {(item.bedrooms || item.bathrooms || item.area_sqm) && (
            <View style={styles.featuresRow}>
              {item.bedrooms && (
                <View style={styles.feature}>
                  <MaterialCommunityIcons name="bed" size={14} color="#666" />
                  <Text style={styles.featureText}>{item.bedrooms}</Text>
                </View>
              )}
              {item.bathrooms && (
                <View style={styles.feature}>
                  <MaterialCommunityIcons name="shower" size={14} color="#666" />
                  <Text style={styles.featureText}>{item.bathrooms}</Text>
                </View>
              )}
              {item.area_sqm && (
                <View style={styles.feature}>
                  <MaterialCommunityIcons name="ruler-square" size={14} color="#666" />
                  <Text style={styles.featureText}>{item.area_sqm}m²</Text>
                </View>
              )}
            </View>
          )}

          <Text style={styles.description} numberOfLines={2}>
            {item.description}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.stat}>
              <MaterialCommunityIcons name="eye" size={12} color="#999" />
              <Text style={styles.statText}>{item.views}</Text>
            </View>
            <View style={styles.stat}>
              <MaterialCommunityIcons name="heart" size={12} color="#999" />
              <Text style={styles.statText}>{item.favorites}</Text>
            </View>
            <Text style={styles.timeText}>
              {new Date(item.created_at).toLocaleDateString('pt-MZ')}
            </Text>
          </View>
        </Card.Content>
      </Card>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      {/* Welcome Header */}
      <View style={styles.header}>
        <View style={styles.welcomeSection}>
          <Text style={styles.welcomeText}>Bem-vindo, {user?.name?.split(' ')[0]}!</Text>
          <Text style={styles.userTypeText}>
            {user?.user_type === 'property_owner' && 'Proprietário de Imóveis'}
            {user?.user_type === 'intermediary' && `Intermediário${user?.is_gold_intermediary ? ' Gold' : ''}`}
            {user?.user_type === 'client' && 'Cliente'}
          </Text>
        </View>
        
        {!user?.contract_signed && (
          <Button
            mode="contained"
            style={styles.contractWarning}
            onPress={() => Alert.alert('Contrato', 'Por favor, assine seu contrato digital para ter acesso completo.')}
            labelStyle={styles.contractWarningText}
          >
            Assinar Contrato
          </Button>
        )}
      </View>

      {/* Search Bar */}
      <View style={styles.searchSection}>
        <Searchbar
          placeholder="Pesquisar imóveis..."
          onChangeText={setSearchQuery}
          value={searchQuery}
          style={styles.searchbar}
          iconColor="#006400"
        />
      </View>

      {/* Filters */}
      <View style={styles.filtersSection}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {filters.map((filter) => (
            <Chip
              key={filter.key}
              selected={selectedFilters.includes(filter.key)}
              onPress={() => toggleFilter(filter.key)}
              style={styles.filterChip}
              icon={filter.icon as any}
              mode={selectedFilters.includes(filter.key) ? 'flat' : 'outlined'}
            >
              {filter.label}
            </Chip>
          ))}
        </ScrollView>
      </View>

      {/* Properties List */}
      <View style={styles.content}>
        {loading && properties.length === 0 ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#006400" />
            <Text style={styles.loadingText}>Carregando propriedades...</Text>
          </View>
        ) : (
          <FlatList
            data={properties}
            renderItem={renderProperty}
            keyExtractor={(item) => item.id}
            numColumns={1}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
            }
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <MaterialCommunityIcons name="home-search" size={60} color="#ccc" />
                <Text style={styles.emptyText}>Nenhuma propriedade encontrada</Text>
                <Text style={styles.emptySubtext}>
                  Tente ajustar seus filtros ou seja o primeiro a adicionar uma propriedade!
                </Text>
              </View>
            }
          />
        )}
      </View>

      {/* Floating Action Button */}
      {user?.user_type === 'property_owner' && user?.contract_signed && (
        <FAB
          icon="plus"
          style={styles.fab}
          onPress={() => Alert.alert('Adicionar', 'Navegue para a aba "Adicionar" para criar uma nova propriedade')}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    elevation: 2,
  },
  welcomeSection: {
    flex: 1,
  },
  welcomeText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  userTypeText: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  contractWarning: {
    backgroundColor: '#FF9800',
    borderRadius: 20,
  },
  contractWarningText: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  searchSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  searchbar: {
    backgroundColor: '#F5F5F5',
  },
  filtersSection: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  filterChip: {
    marginRight: 8,
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666666',
  },
  listContainer: {
    padding: 16,
  },
  propertyContainer: {
    marginBottom: 16,
  },
  propertyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  propertyImageContainer: {
    position: 'relative',
    height: 180,
  },
  propertyImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  noImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#F5F5F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'space-between',
    padding: 12,
  },
  priceTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#006400',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  priceText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },
  favoriteButton: {
    alignSelf: 'flex-end',
    alignItems: 'center',
    justifyContent: 'center',
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  distanceTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  distanceText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
    marginLeft: 4,
  },
  propertyContent: {
    padding: 16,
  },
  propertyHeader: {
    marginBottom: 8,
  },
  propertyTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  propertyType: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  propertyTypeText: {
    fontSize: 12,
    color: '#006400',
    marginLeft: 4,
    fontWeight: '500',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  locationText: {
    fontSize: 13,
    color: '#666666',
    marginLeft: 4,
    flex: 1,
  },
  featuresRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
  },
  featureText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 4,
  },
  description: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 12,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stat: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statText: {
    fontSize: 11,
    color: '#999999',
    marginLeft: 4,
  },
  timeText: {
    fontSize: 11,
    color: '#999999',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#cccccc',
    marginTop: 16,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999999',
    marginTop: 8,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    margin: 16,
    right: 0,
    bottom: 0,
    backgroundColor: '#006400',
  },
});