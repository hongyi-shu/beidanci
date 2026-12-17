package io.github.hongyishu.beidanci;

import android.content.res.Configuration;
import android.graphics.Color;
import android.view.View;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** 让状态栏和导航条后面的底色跟随当前外观。较旧的系统网页组件画不到这两处。 */
@CapacitorPlugin(name = "Look")
public class LookPlugin extends Plugin {
    private Integer current;

    @PluginMethod
    public void setColor(PluginCall call) {
        final int color;
        try {
            color = Color.parseColor(call.getString("color", "#faf8f1"));
        } catch (IllegalArgumentException e) {
            call.reject("颜色格式不对");
            return;
        }
        current = color;
        getActivity().getWindow().getDecorView().post(() -> {
            apply();
            call.resolve();
        });
    }

    private void apply() {
        getBridge().getWebView().setBackgroundColor(current);
        getActivity().getWindow().getDecorView().setBackgroundColor(current);
    }

    /** 系统切换深浅色时，底色会被 Capacitor 重置，这里改回来 */
    @Override
    protected void handleOnConfigurationChanged(Configuration newConfig) {
        super.handleOnConfigurationChanged(newConfig);
        View decor = getActivity().getWindow().getDecorView();
        if (current != null) decor.postDelayed(this::apply, 100);
    }
}
