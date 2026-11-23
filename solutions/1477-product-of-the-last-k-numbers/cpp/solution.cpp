#include <vector>

using namespace std;

class ProductOfNumbers {
private:
    vector<int> prefix;

public:
    ProductOfNumbers() {
        // Initialize with 1 as a neutral multiplicative base
        prefix = {1};
    }
    
    void add(int num) {
        if (num == 0) {
            // Reset prefix products since any window spanning across 0 has a product of 0
            prefix = {1};
        } else {
            prefix.push_back(prefix.back() * num);
        }
    }
    
    int getProduct(int k) {
        int n = prefix.size();
        // If k >= n, a 0 was encountered within the last k elements
        if (k >= n) {
            return 0;
        }
        return prefix.back() / prefix[n - 1 - k];
    }
};