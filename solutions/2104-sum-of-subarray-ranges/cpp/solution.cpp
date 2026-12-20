while (!st.empty()) st.pop();

        // 2. Add the sum of all subarray maximums
        for (int right = 0; right <= n; ++right) {
            while (!st.empty() && (right == n || nums[st.top()] <= nums[right])) {
                int mid = st.top();
                st.pop();
                int left = st.empty() ? -1 : st.top();
                answer += static_cast<long long>(nums[mid]) * (mid - left) * (right - mid);
            }
            st.push(right);
        }

        return answer;
    }
};