import React, { useState } from 'react';
import { StyleSheet, Text, View, ScrollView, Image, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

const UNBOXING_POSTS = [
  {
    id: 1,
    customerName: "Sarah M.",
    boxType: "Beauty",
    date: "2 days ago",
    image: "https://images.unsplash.com/photo-1512496015851-a1dc8a473fb4?q=80&w=600&auto=format&fit=crop",
    caption: "Absolutely loving this month's beauty curation! ✨",
    rating: 5,
  },
  {
    id: 2,
    customerName: "Raj P.",
    boxType: "Snacks",
    date: "5 days ago",
    image: "https://images.unsplash.com/photo-1599598425947-330026296b01?q=80&w=600&auto=format&fit=crop",
    caption: "Midnight cravings sorted! 🍿",
    rating: 4,
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('gallery');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>PersonaBox Mobile</Text>
      </View>

      <View style={styles.tabs}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'gallery' && styles.activeTab]}
          onPress={() => setActiveTab('gallery')}
        >
          <Text style={[styles.tabText, activeTab === 'gallery' && styles.activeTabText]}>Unboxing Gallery</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'recommendations' && styles.activeTab]}
          onPress={() => setActiveTab('recommendations')}
        >
          <Text style={[styles.tabText, activeTab === 'recommendations' && styles.activeTabText]}>TF.js Recommendations</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        {activeTab === 'gallery' ? (
          <View style={styles.gallery}>
            <Text style={styles.sectionTitle}>Community Unboxings</Text>
            {UNBOXING_POSTS.map(post => (
              <View key={post.id} style={styles.card}>
                <Image source={{ uri: post.image }} style={styles.cardImage} />
                <View style={styles.cardContent}>
                  <View style={styles.cardHeader}>
                    <Text style={styles.customerName}>{post.customerName}</Text>
                    <Text style={styles.rating}>⭐ {post.rating}.0</Text>
                  </View>
                  <Text style={styles.boxType}>{post.boxType} Box • {post.date}</Text>
                  <Text style={styles.caption}>"{post.caption}"</Text>
                </View>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.recommendations}>
            <Text style={styles.sectionTitle}>Your AI Recommendations</Text>
            <View style={styles.card}>
              <Text style={styles.infoText}>
                Our Node.js backend now runs TensorFlow.js (@tensorflow/tfjs-node) 
                to perform matrix multiplication against user and product feature 
                tensors, achieving a highly personalized collaborative filtering score!
              </Text>
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    padding: 20,
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#0f172a',
    fontStyle: 'italic',
  },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  tab: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center',
  },
  activeTab: {
    borderBottomWidth: 2,
    borderBottomColor: '#3b82f6',
  },
  tabText: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#3b82f6',
  },
  content: {
    flex: 1,
    padding: 15,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#1e293b',
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    overflow: 'hidden',
  },
  cardImage: {
    width: '100%',
    height: 250,
  },
  cardContent: {
    padding: 15,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  customerName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#0f172a',
  },
  rating: {
    fontSize: 14,
    color: '#f59e0b',
    fontWeight: 'bold',
  },
  boxType: {
    fontSize: 12,
    color: '#64748b',
    marginBottom: 8,
  },
  caption: {
    fontSize: 14,
    color: '#334155',
    lineHeight: 20,
  },
  gallery: {
    paddingBottom: 20,
  },
  recommendations: {
    paddingBottom: 20,
  },
  infoText: {
    fontSize: 15,
    color: '#334155',
    lineHeight: 22,
    padding: 20,
  }
});
