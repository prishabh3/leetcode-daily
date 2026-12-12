// Find the two largest absolute values in O
        (N) time
        for (int x : nums) {
            long long ax = abs(static_cast<long long>
            (x));
            if (ax >= max1) {
                max2 = max1;
                max1 = ax;
            } else if (ax > max2) {
                max2 = ax;
            }
        }
        
        return max1 * max2 * 100000LL;
    }
};