// Try replacing s[i] for each index i
        for (int i = 0; i < n; ++i) {
            int left_end = (i == 0) ? -1 : pref[i - 
            1];
            int right_start = (i == n - 1) ? m : suff
            [i + 1];
            
            if (left_end < m && right_start > -1 && 
            left_end + 1 < right_start) {
                return true;
            }
        }
        
        return false;
    }
};