package io.github.hongyishu.beidanci;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(LookPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
