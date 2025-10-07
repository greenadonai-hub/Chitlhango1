import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {
  Card,
  Button,
  TextInput,
  SegmentedButtons,
  ActivityIndicator,
  Chip,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

interface PaymentData {
  paymentType: string;
  amount: number;
  paymentMethod: string;
  phoneNumber: string;
}

export default function PaymentScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { user } = useAuth();
  
  const paymentType = route.params?.paymentType || 'gold_upgrade';
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState<PaymentData>({
    paymentType: paymentType,
    amount: paymentType === 'gold_upgrade' ? 1000 : 0,
    paymentMethod: '',
    phoneNumber: '',
  });

  const handlePayment = async () => {
    if (!formData.paymentMethod) {
      Alert.alert('Erro', 'Selecione um método de pagamento');
      return;
    }
    
    if (!formData.phoneNumber) {
      Alert.alert('Erro', 'Digite o número de telefone para pagamento');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(`/payments/simulate?user_id=${user?.id}`, {
        payment_type: formData.paymentType,
        amount: formData.amount,
        payment_method: formData.paymentMethod,
        phone_number: formData.phoneNumber,
      });

      const paymentResult = response.data;
      
      Alert.alert(
        'Pagamento Simulado!',
        `Referência: ${paymentResult.reference_number}\nStatus: ${paymentResult.status}\n\nEm um ambiente real, você receberia um SMS com instruções de pagamento.`,
        [
          {
            text: 'OK',
            onPress: () => {
              if (formData.paymentType === 'gold_upgrade') {
                Alert.alert(
                  'Parabéns!',
                  'Agora você é um Intermediário Gold! Suas transações não terão divisão de comissão.',
                  [{ text: 'OK', onPress: () => navigation.goBack() }]
                );
              } else {
                navigation.goBack();
              }
            },
          },
        ]
      );
    } catch (error: any) {
      console.error('Payment error:', error);
      Alert.alert('Erro', error.response?.data?.detail || 'Erro ao processar pagamento');
    } finally {
      setLoading(false);
    }
  };

  const getPaymentTitle = () => {
    switch (formData.paymentType) {
      case 'gold_upgrade':
        return 'Upgrade para Intermediário Gold';
      case 'commission':
        return 'Pagamento de Comissão';
      default:
        return 'Pagamento';
    }
  };

  const getPaymentDescription = () => {
    switch (formData.paymentType) {
      case 'gold_upgrade':
        return 'Torne-se um Intermediário Gold e mantenha 100% das suas comissões por apenas 1000 MT/mês.';
      case 'commission':
        return 'Pagamento referente às comissões devidas à Green Property Mozambique.';
      default:
        return 'Processo de pagamento seguro via e-Mola ou m-Pesa.';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.contentContainer}>
          <Card style={styles.card}>
            <Card.Content>
              <View style={styles.header}>
                <MaterialCommunityIcons name="credit-card" size={40} color="#006400" />
                <Text style={styles.title}>{getPaymentTitle()}</Text>
                <Text style={styles.subtitle}>{getPaymentDescription()}</Text>
              </View>

              {/* Payment Amount */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Valor do Pagamento</Text>
                <View style={styles.amountContainer}>
                  <Text style={styles.amountText}>
                    {new Intl.NumberFormat('pt-MZ', {
                      style: 'currency',
                      currency: 'MZN',
                    }).format(formData.amount)}
                  </Text>
                  {formData.paymentType === 'gold_upgrade' && (
                    <Text style={styles.amountSubtext}>Mensalidade recorrente</Text>
                  )}
                </View>
              </View>

              {/* Payment Method */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Método de Pagamento</Text>
                <SegmentedButtons
                  value={formData.paymentMethod}
                  onValueChange={(value) => setFormData({ ...formData, paymentMethod: value })}
                  buttons={[
                    {
                      value: 'e_mola',
                      label: 'e-Mola',
                      icon: 'cellphone',
                    },
                    {
                      value: 'm_pesa',
                      label: 'm-Pesa',
                      icon: 'cellphone-arrow-down',
                    },
                  ]}
                />
              </View>

              {/* Phone Number */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Número de Telefone</Text>
                <TextInput
                  label={`Número ${formData.paymentMethod === 'e_mola' ? 'e-Mola' : 'm-Pesa'}`}
                  value={formData.phoneNumber}
                  onChangeText={(text) => setFormData({ ...formData, phoneNumber: text })}
                  mode="outlined"
                  style={styles.input}
                  keyboardType="phone-pad"
                  placeholder={formData.paymentMethod === 'e_mola' ? '866500009' : '848613047'}
                  left={<TextInput.Icon icon="phone" />}
                />
                <Text style={styles.helperText}>
                  {formData.paymentMethod === 'e_mola' 
                    ? 'Número registrado na e-Mola para débito' 
                    : 'Número registrado no m-Pesa para débito'
                  }
                </Text>
              </View>

              {/* Gold Benefits (if upgrade) */}
              {formData.paymentType === 'gold_upgrade' && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Benefícios Gold</Text>
                  <View style={styles.benefitsList}>
                    <View style={styles.benefitItem}>
                      <MaterialCommunityIcons name="star" size={20} color="#FFD700" />
                      <Text style={styles.benefitText}>100% das comissões são suas</Text>
                    </View>
                    <View style={styles.benefitItem}>
                      <MaterialCommunityIcons name="trending-up" size={20} color="#006400" />
                      <Text style={styles.benefitText}>Prioridade nos resultados de busca</Text>
                    </View>
                    <View style={styles.benefitItem}>
                      <MaterialCommunityIcons name="shield-star" size={20} color="#006400" />
                      <Text style={styles.benefitText}>Badge Gold no seu perfil</Text>
                    </View>
                    <View style={styles.benefitItem}>
                      <MaterialCommunityIcons name="headset" size={20} color="#006400" />
                      <Text style={styles.benefitText}>Suporte prioritário</Text>
                    </View>
                  </View>
                </View>
              )}

              {/* Payment Instructions */}
              <Card style={styles.instructionCard}>
                <Card.Content>
                  <Text style={styles.instructionTitle}>Instruções de Pagamento</Text>
                  <Text style={styles.instructionText}>
                    1. Confirme o valor e método de pagamento{'\n'}
                    2. Clique em "Simular Pagamento"{'\n'}
                    3. Um SMS será enviado com instruções{'\n'}
                    4. Complete o pagamento no seu celular{'\n'}
                    5. Aguarde a confirmação automática
                  </Text>
                  
                  <View style={styles.securityNote}>
                    <MaterialCommunityIcons name="shield-check" size={16} color="#006400" />
                    <Text style={styles.securityText}>
                      Pagamentos 100% seguros via operadoras moçambicanas
                    </Text>
                  </View>
                </Card.Content>
              </Card>

              {/* Action Buttons */}
              <Button
                mode="contained"
                onPress={handlePayment}
                style={styles.payButton}
                labelStyle={styles.payButtonText}
                disabled={loading || !formData.paymentMethod || !formData.phoneNumber}
                icon="credit-card"
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  'Simular Pagamento'
                )}
              </Button>

              <Button
                mode="text"
                onPress={() => navigation.goBack()}
                style={styles.cancelButton}
                labelStyle={styles.cancelButtonText}
              >
                Cancelar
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
    borderRadius: 12,
    elevation: 3,
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#006400',
    marginTop: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#666666',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 20,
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
  amountContainer: {
    alignItems: 'center',
    backgroundColor: '#F0F8F0',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#006400',
  },
  amountText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#006400',
  },
  amountSubtext: {
    fontSize: 12,
    color: '#666666',
    marginTop: 4,
  },
  input: {
    marginBottom: 8,
  },
  helperText: {
    fontSize: 12,
    color: '#666666',
    marginLeft: 12,
  },
  benefitsList: {
    backgroundColor: '#FFF8DC',
    borderRadius: 8,
    padding: 16,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  benefitText: {
    fontSize: 14,
    color: '#333333',
    marginLeft: 12,
    flex: 1,
  },
  instructionCard: {
    backgroundColor: '#F5F5F5',
    marginBottom: 24,
  },
  instructionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 13,
    color: '#666666',
    lineHeight: 18,
    marginBottom: 12,
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E8',
    padding: 8,
    borderRadius: 6,
  },
  securityText: {
    fontSize: 12,
    color: '#006400',
    marginLeft: 6,
    fontWeight: '500',
  },
  payButton: {
    backgroundColor: '#006400',
    paddingVertical: 12,
    borderRadius: 25,
    marginBottom: 12,
  },
  payButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  cancelButton: {
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#666666',
    fontSize: 14,
  },
});