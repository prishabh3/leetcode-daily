long long right_count = n - i - 1;
            long long right_avg = (right_count == 0) ? 0 : (total_sum - prefix_sum) / right_count;
            
            long long diff = abs(left_avg - right_avg);
            if (diff < min_diff) {
                min_diff = diff;
                best_idx = i;
            }
        }
        
        return best_idx;
    }
};