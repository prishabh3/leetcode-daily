for (int i = 0; i < static_cast<int>(nums.size()); ++i) {
            pos[nums[i]] = i;
        }
        
        for (const auto& op : operations) {
            int old_val = op[0];
            int new_val = op[1];
            
            int idx = pos[old_val];
            nums[idx] = new_val;
            pos[new_val] = idx;
        }
        
        return nums;
    }
};