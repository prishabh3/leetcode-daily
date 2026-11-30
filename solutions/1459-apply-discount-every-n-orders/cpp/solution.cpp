#include <vector>

using namespace std;

class Cashier {
private:
    int n;
    int customer_count;
    double discount_factor;
    int price_map[201] = {0};

public:
    Cashier(int n, int discount, vector<int>& products, vector<int>& prices)
        : n(n), customer_count(0), discount_factor((100.0 - discount) / 100.0) {
        for (size_t i = 0; i < products.size(); ++i) {
            price_map[products[i]] = prices[i];
        }
    }
    
    double getBill(vector<int> product, vector<int> amount) {
        long long subtotal = 0;
        for (size_t i = 0; i < product.size(); ++i) {
            subtotal += static_cast<long long>(price_map[product[i]]) * amount[i];
        }
        
        customer_count++;
        if (customer_count % n == 0) {
            return subtotal * discount_factor;
        }
        return static_cast<double>(subtotal);
    }
};