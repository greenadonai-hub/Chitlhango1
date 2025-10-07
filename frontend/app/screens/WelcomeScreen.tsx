import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  Animated,
} from 'react-native';
import { Button } from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';

const { width, height } = Dimensions.get('window');

export default function WelcomeScreen() {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const fadeAnim = new Animated.Value(0);
  const slideAnim = new Animated.Value(50);

  useEffect(() => {
    // Redirect if user is already logged in
    if (user) {
      navigation.replace('Main');
      return;
    }

    // Animate welcome screen
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [user]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Animated.View 
          style={[
            styles.logoContainer,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          <MaterialCommunityIcons 
            name="home-city" 
            size={80} 
            color="#006400" 
          />
          <Text style={styles.title}>Chitlhango</Text>
          <Text style={styles.subtitle}>by Green Property Mozambique</Text>
        </Animated.View>
      </View>

      <Animated.View 
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        <View style={styles.featureContainer}>
          <View style={styles.feature}>
            <MaterialCommunityIcons name="artificial-intelligence" size={40} color="#006400" />
            <Text style={styles.featureText}>IA Integrada</Text>
          </View>
          <View style={styles.feature}>
            <MaterialCommunityIcons name="shield-check" size={40} color="#006400" />
            <Text style={styles.featureText}>Contratos Digitais</Text>
          </View>
          <View style={styles.feature}>
            <MaterialCommunityIcons name="map-marker" size={40} color="#006400" />
            <Text style={styles.featureText}>Localização Precisa</Text>
          </View>
        </View>

        <Text style={styles.description}>
          A primeira plataforma imobiliária inteligente de Moçambique. 
          Conectamos proprietários, intermediários e clientes de forma segura e moderna.
        </Text>

        <View style={styles.buttonContainer}>
          <Button
            mode="contained"
            onPress={() => navigation.navigate('Register')}
            style={styles.primaryButton}
            labelStyle={styles.primaryButtonText}
            icon="account-plus"
          >
            Criar Conta
          </Button>
          
          <Button
            mode="outlined"
            onPress={() => navigation.navigate('Login')}
            style={styles.secondaryButton}
            labelStyle={styles.secondaryButtonText}
            icon="login"
          >
            Já tenho conta
          </Button>
        </View>

        <View style={styles.languageInfo}>
          <MaterialCommunityIcons name="translate" size={20} color="#666" />
          <Text style={styles.languageText}>
            Disponível em 9 idiomas • Português • English • Français • العربية
          </Text>
        </View>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAFA',
  },
  header: {
    flex: 0.4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  logoContainer: {
    alignItems: 'center',
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#006400',
    marginTop: 10,
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    marginTop: 5,
  },
  content: {
    flex: 0.6,
    paddingHorizontal: 20,
    paddingTop: 30,
  },
  featureContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 30,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 20,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  feature: {
    alignItems: 'center',
    flex: 1,
  },
  featureText: {
    fontSize: 12,
    color: '#333',
    marginTop: 8,
    textAlign: 'center',
    fontWeight: '500',
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    color: '#333333',
    textAlign: 'center',
    marginBottom: 40,
  },
  buttonContainer: {
    marginBottom: 30,
  },
  primaryButton: {
    backgroundColor: '#006400',
    paddingVertical: 8,
    borderRadius: 25,
    marginBottom: 15,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  secondaryButton: {
    borderColor: '#006400',
    borderWidth: 2,
    paddingVertical: 8,
    borderRadius: 25,
  },
  secondaryButtonText: {
    color: '#006400',
    fontSize: 16,
    fontWeight: '600',
  },
  languageInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  languageText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 8,
    textAlign: 'center',
    lineHeight: 16,
  },
});